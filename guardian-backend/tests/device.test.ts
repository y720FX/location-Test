import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp, mockPrisma, signTestToken } from './helpers/buildApp';

describe('Device Routes', () => {
  let app: FastifyInstance;
  let managerToken: string;
  let clientToken: string;

  beforeAll(async () => {
    app = await buildTestApp();
    managerToken = signTestToken(app, { device_id: 'device-manager-001', role: 'manager' });
    clientToken = signTestToken(app, { device_id: 'device-client-001', role: 'client' });
  });

  afterAll(async () => {
    await app.close();
  });

  // ── PATCH /api/v1/device/config ──────────────────────────────

  describe('PATCH /api/v1/device/config', () => {
    it('管理端更新 mode 和 interval → 200', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.device.update).mockResolvedValueOnce({
        id: 'device-client-001',
        name: '小明的手机',
        role: 'client',
        fcm_token: 'fcm-token',
        manager_fcm_token: null,
        report_mode: 'manual',
        report_interval: 120,
        created_at: new Date(),
        updated_at: new Date(),
      });

      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001', mode: 'manual', interval: 120 },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data.mode).toBe('manual');
      expect(body.data.interval).toBe(120);
    });

    it('只更新 mode → 200', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.device.update).mockResolvedValueOnce({
        id: 'device-client-001',
        name: '小明的手机',
        role: 'client',
        fcm_token: 'fcm-token',
        manager_fcm_token: null,
        report_mode: 'auto',
        report_interval: 60,
        created_at: new Date(),
        updated_at: new Date(),
      });

      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001', mode: 'auto' },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().data.mode).toBe('auto');
    });

    it('interval 小于最小值 60 → 400', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001', interval: 10 },
      });
      expect(res.statusCode).toBe(400);
    });

    it('interval 大于最大值 3600 → 400', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001', interval: 9999 },
      });
      expect(res.statusCode).toBe(400);
    });

    it('mode 值无效 → 400', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001', mode: 'paused' },
      });
      expect(res.statusCode).toBe(400);
    });

    it('未绑定设备 → 403', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce(null);
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'unknown-device', mode: 'auto' },
      });
      expect(res.statusCode).toBe(403);
    });

    it('client 无权调用 → 403', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { device_id: 'device-client-001', mode: 'auto' },
      });
      expect(res.statusCode).toBe(403);
    });

    it('无认证 → 401', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/device/config',
        payload: { device_id: 'device-client-001', mode: 'auto' },
      });
      expect(res.statusCode).toBe(401);
    });
  });

  // ── POST /api/v1/device/bind ─────────────────────────────────

  describe('POST /api/v1/device/bind', () => {
    it('管理端绑定客户端设备 → 200', async () => {
      vi.mocked(mockPrisma.device.findUnique).mockResolvedValueOnce({
        id: 'device-client-001',
        role: 'client',
        name: '小明的手机',
      } as any);
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce(null);
      vi.mocked(mockPrisma.deviceBinding.create).mockResolvedValueOnce({
        id: 'binding-new-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/device/bind',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { client_id: 'device-client-001' },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('binding_id');
    });

    it('重复绑定 → 幂等返回 200', async () => {
      vi.mocked(mockPrisma.device.findUnique).mockResolvedValueOnce({
        id: 'device-client-001',
        role: 'client',
        name: '小明的手机',
      } as any);
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/device/bind',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { client_id: 'device-client-001' },
      });

      expect(res.statusCode).toBe(200);
    });

    it('绑定不存在的设备 → 404', async () => {
      vi.mocked(mockPrisma.device.findUnique).mockResolvedValueOnce(null);
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/device/bind',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { client_id: 'non-existent-device' },
      });
      expect(res.statusCode).toBe(404);
    });

    it('client 无法调用绑定接口 → 403', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/device/bind',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { client_id: 'device-client-001' },
      });
      expect(res.statusCode).toBe(403);
    });
  });

  // ── POST /api/v1/sos/acknowledge ─────────────────────────────

  describe('POST /api/v1/sos/acknowledge', () => {
    it('管理端确认 SOS 已处理 → 200', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.sosEvent.findFirst).mockResolvedValueOnce({
        id: 'sos-001',
        device_id: 'device-client-001',
        lat: 31.23,
        lng: 121.47,
        address: null,
        acknowledged_at: null,
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.sosEvent.update).mockResolvedValueOnce({} as any);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/sos/acknowledge',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { sos_id: 'sos-001', device_id: 'device-client-001' },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data.sos_id).toBe('sos-001');
    });

    it('SOS 事件不存在 → 404', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.sosEvent.findFirst).mockResolvedValueOnce(null);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/sos/acknowledge',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { sos_id: 'non-existent-sos', device_id: 'device-client-001' },
      });
      expect(res.statusCode).toBe(404);
    });
  });

  // ── GET /health ──────────────────────────────────────────────

  describe('GET /health', () => {
    it('健康检查 → 200', async () => {
      const res = await app.inject({ method: 'GET', url: '/health' });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toHaveProperty('status', 'ok');
    });
  });
});
