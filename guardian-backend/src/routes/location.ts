import type { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { requireClient, requireManager } from '../hooks/authenticate';
import { sendSosAlert, sendPullRequest } from '../services/fcm';
import { reverseGeocode } from '../services/geocode';

interface ReportBody {
  lat: number;
  lng: number;
  accuracy: number;
  speed?: number;
  altitude?: number;
  timestamp: string;
  pull_request_id?: string;
}

interface LatestQuery {
  device_id: string;
}

interface HistoryQuery {
  device_id: string;
  date?: string;
  limit?: number;
}

interface PullBody {
  device_id: string;
}

export default async function locationRoutes(app: FastifyInstance) {
  /** POST /api/v1/location/report — 客户端上报位置 */
  app.post<{ Body: ReportBody }>(
    '/location/report',
    {
      preHandler: requireClient,
      schema: {
        body: {
          type: 'object',
          required: ['lat', 'lng', 'accuracy', 'timestamp'],
          properties: {
            lat: { type: 'number', minimum: -90, maximum: 90 },
            lng: { type: 'number', minimum: -180, maximum: 180 },
            accuracy: { type: 'number', minimum: 0 },
            speed: { type: 'number' },
            altitude: { type: 'number' },
            timestamp: { type: 'string' },
            pull_request_id: { type: 'string' },
          },
        },
      },
    },
    async (req, reply) => {
      const { device_id } = req.user;
      const { lat, lng, accuracy, speed, altitude, timestamp, pull_request_id } = req.body;

      const location = await app.prisma.location.create({
        data: {
          device_id,
          lat,
          lng,
          accuracy,
          speed: speed ?? null,
          altitude: altitude ?? null,
          source: 'auto',
        },
      });

      // 更新 Redis 位置缓存，TTL 10 分钟
      const cacheData = { lat, lng, accuracy, source: 'auto', created_at: location.created_at.toISOString() };
      await app.redis.setex(`latest:${device_id}`, 600, JSON.stringify(cacheData));

      // 通过 WebSocket 广播给订阅该设备的管理端
      app.wsManager.broadcast(device_id, {
        type: 'location_update',
        data: { lat, lng, accuracy, timestamp, pull_request_id: pull_request_id ?? undefined },
      });

      // 如果是主动拉取，通知管理端拉取完成
      if (pull_request_id) {
        const pullData = await app.redis.get(`pull:${pull_request_id}`);
        if (pullData) {
          const { manager_id } = JSON.parse(pullData) as { manager_id: string; device_id: string };
          app.wsManager.sendToManager(manager_id, {
            type: 'pull_result',
            data: { request_id: pull_request_id, lat, lng, accuracy, timestamp },
          });
          await app.redis.del(`pull:${pull_request_id}`);
        }
      }

      // 异步触发逆地理编码，不阻塞响应
      setImmediate(async () => {
        const address = await reverseGeocode(lat, lng);
        if (address) {
          await app.prisma.location.update({
            where: { id: location.id },
            data: { address },
          });
          const updated = { ...cacheData, address };
          await app.redis.setex(`latest:${device_id}`, 600, JSON.stringify(updated));
        }
      });

      // 获取设备最新配置随响应下发给客户端
      const device = await app.prisma.device.findUnique({
        where: { id: device_id },
        select: { report_mode: true, report_interval: true },
      });

      return reply.send({
        code: 0,
        message: 'ok',
        data: {
          config: {
            mode: device?.report_mode ?? 'auto',
            interval: device?.report_interval ?? 60,
          },
        },
      });
    },
  );

  /** POST /api/v1/location/sos — SOS 紧急上报 */
  app.post<{ Body: ReportBody }>(
    '/location/sos',
    {
      preHandler: requireClient,
      schema: {
        body: {
          type: 'object',
          required: ['lat', 'lng', 'accuracy', 'timestamp'],
          properties: {
            lat: { type: 'number', minimum: -90, maximum: 90 },
            lng: { type: 'number', minimum: -180, maximum: 180 },
            accuracy: { type: 'number', minimum: 0 },
            speed: { type: 'number' },
            altitude: { type: 'number' },
            timestamp: { type: 'string' },
          },
        },
      },
    },
    async (req, reply) => {
      const { device_id } = req.user;
      const { lat, lng, accuracy, speed, altitude } = req.body;

      // SOS 限流：同一设备 60 秒内最多 3 次
      const rateLimitKey = `sos_rate:${device_id}`;
      const count = await app.redis.incr(rateLimitKey);
      if (count === 1) await app.redis.expire(rateLimitKey, 60);
      if (count > 3) {
        return reply.code(429).send({ code: 429, message: 'SOS rate limit exceeded', data: null });
      }

      const sosId = uuidv4();

      await app.prisma.location.create({
        data: { device_id, lat, lng, accuracy, speed: speed ?? null, altitude: altitude ?? null, is_sos: true, source: 'sos' },
      });

      const sosEvent = await app.prisma.sosEvent.create({
        data: { id: sosId, device_id, lat, lng },
      });

      // 查找绑定的管理端设备列表，推送 FCM
      const bindings = await app.prisma.deviceBinding.findMany({
        where: { client_id: device_id },
        include: { manager: { select: { id: true, fcm_token: true, manager_fcm_token: true } } },
      });

      const now = new Date().toISOString();
      const notifyManagers = bindings.map(async (b) => {
        const token = b.manager.manager_fcm_token ?? b.manager.fcm_token;
        try {
          await sendSosAlert({ managerToken: token, sosId, deviceId: device_id, lat, lng, address: null, time: now });
        } catch {
          // 推送失败不影响主流程
        }
        // WebSocket 推送
        app.wsManager.broadcast(device_id, {
          type: 'sos',
          data: { sos_id: sosId, device_id, lat, lng, time: now },
        });
      });
      await Promise.allSettled(notifyManagers);

      // 异步逆地理编码
      setImmediate(async () => {
        const address = await reverseGeocode(lat, lng);
        if (address) {
          await app.prisma.sosEvent.update({ where: { id: sosId }, data: { address } });
        }
      });

      return reply.send({ code: 0, message: 'ok', data: { sos_id: sosEvent.id } });
    },
  );

  /** GET /api/v1/location/latest — 管理端获取设备最新位置 */
  app.get<{ Querystring: LatestQuery }>(
    '/location/latest',
    {
      preHandler: requireManager,
      schema: {
        querystring: {
          type: 'object',
          required: ['device_id'],
          properties: { device_id: { type: 'string' } },
        },
      },
    },
    async (req, reply) => {
      const { device_id } = req.query;
      const managerId = req.user.device_id;

      // 验证绑定关系
      const binding = await app.prisma.deviceBinding.findFirst({
        where: { client_id: device_id, manager_id: managerId },
      });
      if (!binding) {
        return reply.code(403).send({ code: 403, message: 'Device not bound to this manager', data: null });
      }

      // 优先读 Redis 缓存
      const cached = await app.redis.get(`latest:${device_id}`);
      if (cached) {
        return reply.send({ code: 0, message: 'ok', data: JSON.parse(cached) });
      }

      // 缓存未命中则查数据库
      const loc = await app.prisma.location.findFirst({
        where: { device_id },
        orderBy: { created_at: 'desc' },
      });

      if (!loc) {
        return reply.code(404).send({ code: 404, message: 'No location found', data: null });
      }

      const data = {
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        address: loc.address,
        source: loc.source,
        created_at: loc.created_at.toISOString(),
      };

      return reply.send({ code: 0, message: 'ok', data });
    },
  );

  /** GET /api/v1/location/history — 历史轨迹 */
  app.get<{ Querystring: HistoryQuery }>(
    '/location/history',
    {
      preHandler: requireManager,
      schema: {
        querystring: {
          type: 'object',
          required: ['device_id'],
          properties: {
            device_id: { type: 'string' },
            date: { type: 'string' },
            limit: { type: 'integer', minimum: 1, maximum: 2000, default: 500 },
          },
        },
      },
    },
    async (req, reply) => {
      const { device_id, date, limit = 500 } = req.query;
      const managerId = req.user.device_id;

      const binding = await app.prisma.deviceBinding.findFirst({
        where: { client_id: device_id, manager_id: managerId },
      });
      if (!binding) {
        return reply.code(403).send({ code: 403, message: 'Device not bound to this manager', data: null });
      }

      const targetDate = date ?? new Date().toISOString().slice(0, 10);
      const start = new Date(`${targetDate}T00:00:00.000Z`);
      const end = new Date(`${targetDate}T23:59:59.999Z`);

      const locations = await app.prisma.location.findMany({
        where: {
          device_id,
          created_at: { gte: start, lte: end },
        },
        orderBy: { created_at: 'asc' },
        take: limit,
      });

      const points = locations.map((l) => ({
        lat: l.lat,
        lng: l.lng,
        accuracy: l.accuracy,
        address: l.address,
        timestamp: l.created_at.toISOString(),
      }));

      return reply.send({
        code: 0,
        message: 'ok',
        data: { device_id, date: targetDate, total_count: points.length, points },
      });
    },
  );

  /** POST /api/v1/location/pull — 管理端主动拉取位置 */
  app.post<{ Body: PullBody }>(
    '/location/pull',
    {
      preHandler: requireManager,
      schema: {
        body: {
          type: 'object',
          required: ['device_id'],
          properties: { device_id: { type: 'string' } },
        },
      },
    },
    async (req, reply) => {
      const { device_id } = req.body;
      const managerId = req.user.device_id;

      const binding = await app.prisma.deviceBinding.findFirst({
        where: { client_id: device_id, manager_id: managerId },
      });
      if (!binding) {
        return reply.code(403).send({ code: 403, message: 'Device not bound to this manager', data: null });
      }

      const clientDevice = await app.prisma.device.findUnique({
        where: { id: device_id },
        select: { fcm_token: true },
      });

      if (!clientDevice) {
        return reply.code(404).send({ code: 404, message: 'Device not found', data: null });
      }

      const requestId = uuidv4();
      // 存储 pull 请求，TTL 20 秒
      await app.redis.setex(
        `pull:${requestId}`,
        20,
        JSON.stringify({ manager_id: managerId, device_id }),
      );

      // FCM 通知客户端立即采集上报
      try {
        await sendPullRequest(clientDevice.fcm_token, requestId);
      } catch {
        // FCM 失败不阻塞
      }

      // 15 秒后若 Redis 中请求还在，说明客户端无响应
      setTimeout(async () => {
        const pending = await app.redis.get(`pull:${requestId}`);
        if (pending) {
          app.wsManager.sendToManager(managerId, {
            type: 'pull_timeout',
            data: { request_id: requestId },
          });
          await app.redis.del(`pull:${requestId}`);
        }
      }, 15000);

      return reply.send({ code: 0, message: 'ok', data: { request_id: requestId } });
    },
  );
}
