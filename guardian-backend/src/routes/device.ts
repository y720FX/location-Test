import type { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { requireManager } from '../hooks/authenticate';
import { sendConfigUpdate } from '../services/fcm';

interface UpdateConfigBody {
  device_id: string;
  mode?: 'auto' | 'manual';
  interval?: number;
}

interface BindBody {
  client_id: string;
}

interface AcknowledgeSosBody {
  sos_id: string;
  device_id: string;
}

export default async function deviceRoutes(app: FastifyInstance) {
  /** PATCH /api/v1/device/config — 管理端更新设备配置 */
  app.patch<{ Body: UpdateConfigBody }>(
    '/device/config',
    {
      preHandler: requireManager,
      schema: {
        body: {
          type: 'object',
          required: ['device_id'],
          properties: {
            device_id: { type: 'string' },
            mode: { type: 'string', enum: ['auto', 'manual'] },
            interval: { type: 'integer', minimum: 60, maximum: 3600 },
          },
        },
      },
    },
    async (req, reply) => {
      const { device_id, mode, interval } = req.body;
      const managerId = req.user.device_id;

      if (!mode && !interval) {
        return reply.code(400).send({ code: 400, message: 'At least one of mode or interval is required', data: null });
      }

      const binding = await app.prisma.deviceBinding.findFirst({
        where: { client_id: device_id, manager_id: managerId },
      });
      if (!binding) {
        return reply.code(403).send({ code: 403, message: 'Device not bound to this manager', data: null });
      }

      const updated = await app.prisma.device.update({
        where: { id: device_id },
        data: {
          ...(mode ? { report_mode: mode } : {}),
          ...(interval ? { report_interval: interval } : {}),
        },
      });

      const config = { mode: updated.report_mode, interval: updated.report_interval };

      // 更新 Redis 缓存
      await app.redis.setex(`config:${device_id}`, 300, JSON.stringify(config));

      // FCM 通知客户端配置已变更
      try {
        await sendConfigUpdate(updated.fcm_token, device_id);
      } catch {
        // 推送失败不影响主流程
      }

      return reply.send({ code: 0, message: 'ok', data: config });
    },
  );

  /** POST /api/v1/device/bind — 管理端绑定客户端设备 */
  app.post<{ Body: BindBody }>(
    '/device/bind',
    {
      preHandler: requireManager,
      schema: {
        body: {
          type: 'object',
          required: ['client_id'],
          properties: { client_id: { type: 'string' } },
        },
      },
    },
    async (req, reply) => {
      const { client_id } = req.body;
      const managerId = req.user.device_id;

      // 验证客户端设备存在且角色正确
      const clientDevice = await app.prisma.device.findUnique({
        where: { id: client_id },
        select: { id: true, role: true, name: true },
      });
      if (!clientDevice || clientDevice.role !== 'client') {
        return reply.code(404).send({ code: 404, message: 'Client device not found', data: null });
      }

      // 已绑定则幂等返回
      const existing = await app.prisma.deviceBinding.findFirst({
        where: { client_id, manager_id: managerId },
      });
      if (existing) {
        return reply.send({ code: 0, message: 'Already bound', data: { binding_id: existing.id } });
      }

      const binding = await app.prisma.deviceBinding.create({
        data: { id: uuidv4(), client_id, manager_id: managerId },
      });

      return reply.send({ code: 0, message: 'ok', data: { binding_id: binding.id } });
    },
  );

  /** POST /api/v1/sos/acknowledge — 管理端确认 SOS 已处理 */
  app.post<{ Body: AcknowledgeSosBody }>(
    '/sos/acknowledge',
    {
      preHandler: requireManager,
      schema: {
        body: {
          type: 'object',
          required: ['sos_id', 'device_id'],
          properties: {
            sos_id: { type: 'string' },
            device_id: { type: 'string' },
          },
        },
      },
    },
    async (req, reply) => {
      const { sos_id, device_id } = req.body;
      const managerId = req.user.device_id;

      const binding = await app.prisma.deviceBinding.findFirst({
        where: { client_id: device_id, manager_id: managerId },
      });
      if (!binding) {
        return reply.code(403).send({ code: 403, message: 'Device not bound to this manager', data: null });
      }

      const sosEvent = await app.prisma.sosEvent.findFirst({
        where: { id: sos_id, device_id },
      });
      if (!sosEvent) {
        return reply.code(404).send({ code: 404, message: 'SOS event not found', data: null });
      }
      if (sosEvent.acknowledged_at) {
        return reply.send({ code: 0, message: 'Already acknowledged', data: { sos_id } });
      }

      await app.prisma.sosEvent.update({
        where: { id: sos_id },
        data: { acknowledged_at: new Date() },
      });

      return reply.send({ code: 0, message: 'ok', data: { sos_id } });
    },
  );
}
