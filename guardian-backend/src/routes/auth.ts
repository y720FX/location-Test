import type { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../hooks/authenticate';

interface RegisterBody {
  device_name: string;
  role: 'client' | 'manager';
  fcm_token: string;
}

interface RefreshBody {
  refresh_token: string;
}

const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;
const REFRESH_TTL_DAYS = 730; // 2 years

export default async function authRoutes(app: FastifyInstance) {
  /** POST /api/v1/auth/register — 设备注册 */
  app.post<{ Body: RegisterBody }>(
    '/auth/register',
    {
      schema: {
        body: {
          type: 'object',
          required: ['device_name', 'role', 'fcm_token'],
          properties: {
            device_name: { type: 'string', minLength: 1, maxLength: 100 },
            role: { type: 'string', enum: ['client', 'manager'] },
            fcm_token: { type: 'string', minLength: 1 },
          },
        },
      },
    },
    async (req, reply) => {
      const { device_name, role, fcm_token } = req.body;

      const device = await app.prisma.device.create({
        data: {
          id: uuidv4(),
          name: device_name,
          role: role as 'client' | 'manager',
          fcm_token,
        },
      });

      const accessToken = app.jwt.sign(
        { device_id: device.id, role: device.role },
        { expiresIn: '365d' },
      );

      const refreshToken = uuidv4();
      await app.prisma.refreshToken.create({
        data: {
          id: uuidv4(),
          device_id: device.id,
          token: refreshToken,
          expires_at: new Date(Date.now() + TWO_YEARS_MS),
        },
      });

      return reply.send({
        code: 0,
        message: 'ok',
        data: {
          device_id: device.id,
          access_token: accessToken,
          refresh_token: refreshToken,
        },
      });
    },
  );

  /** POST /api/v1/auth/token/refresh — 刷新 Token */
  app.post<{ Body: RefreshBody }>(
    '/auth/token/refresh',
    {
      schema: {
        body: {
          type: 'object',
          required: ['refresh_token'],
          properties: {
            refresh_token: { type: 'string', minLength: 1 },
          },
        },
      },
    },
    async (req, reply) => {
      const { refresh_token } = req.body;

      const stored = await app.prisma.refreshToken.findUnique({
        where: { token: refresh_token },
        include: { device: true },
      });

      if (!stored) {
        return reply.code(401).send({ code: 401, message: 'Invalid refresh token', data: null });
      }
      if (stored.expires_at < new Date()) {
        await app.prisma.refreshToken.delete({ where: { id: stored.id } });
        return reply.code(401).send({ code: 401, message: 'Refresh token expired', data: null });
      }

      // 轮换 refresh token
      await app.prisma.refreshToken.delete({ where: { id: stored.id } });
      const newRefreshToken = uuidv4();
      await app.prisma.refreshToken.create({
        data: {
          id: uuidv4(),
          device_id: stored.device_id,
          token: newRefreshToken,
          expires_at: new Date(Date.now() + TWO_YEARS_MS),
        },
      });

      const accessToken = app.jwt.sign(
        { device_id: stored.device.id, role: stored.device.role },
        { expiresIn: `${REFRESH_TTL_DAYS}d` },
      );

      return reply.send({
        code: 0,
        message: 'ok',
        data: { access_token: accessToken, refresh_token: newRefreshToken },
      });
    },
  );

  /** GET /api/v1/device/config — 获取设备当前配置（客户端登录后拉取） */
  app.get(
    '/device/config',
    { preHandler: requireAuth },
    async (req, reply) => {
      const { device_id } = req.user;

      // 先查 Redis
      const cached = await app.redis.get(`config:${device_id}`);
      if (cached) {
        return reply.send({ code: 0, message: 'ok', data: JSON.parse(cached) });
      }

      const device = await app.prisma.device.findUnique({
        where: { id: device_id },
        select: { id: true, report_mode: true, report_interval: true },
      });

      if (!device) {
        return reply.code(404).send({ code: 404, message: 'Device not found', data: null });
      }

      const config = { mode: device.report_mode, interval: device.report_interval };
      await app.redis.setex(`config:${device_id}`, 300, JSON.stringify(config));

      return reply.send({ code: 0, message: 'ok', data: config });
    },
  );
}
