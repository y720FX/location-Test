import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp, mockPrisma, signTestToken } from './helpers/buildApp';

describe('Auth Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  // ── POST /api/v1/auth/register ──────────────────────────────

  describe('POST /api/v1/auth/register', () => {
    it('注册 client 设备 → 返回 device_id、access_token、refresh_token', async () => {
      const fakeDevice = {
        id: 'device-client-001',
        name: '小明的手机',
        role: 'client' as const,
        fcm_token: 'fcm-client-token',
        manager_fcm_token: null,
        report_mode: 'auto' as const,
        report_interval: 60,
        created_at: new Date(),
        updated_at: new Date(),
      };
      vi.mocked(mockPrisma.device.create).mockResolvedValueOnce(fakeDevice);
      vi.mocked(mockPrisma.refreshToken.create).mockResolvedValueOnce({
        id: 'rt-001',
        device_id: fakeDevice.id,
        token: 'refresh-token-value',
        expires_at: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000),
        created_at: new Date(),
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: { device_name: '小明的手机', role: 'client', fcm_token: 'fcm-client-token' },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('device_id', fakeDevice.id);
      expect(body.data).toHaveProperty('access_token');
      expect(body.data).toHaveProperty('refresh_token');
      expect(typeof body.data.access_token).toBe('string');
    });

    it('注册 manager 设备 → 成功', async () => {
      const fakeDevice = {
        id: 'device-manager-001',
        name: '管理员设备',
        role: 'manager' as const,
        fcm_token: 'fcm-manager-token',
        manager_fcm_token: null,
        report_mode: 'auto' as const,
        report_interval: 60,
        created_at: new Date(),
        updated_at: new Date(),
      };
      vi.mocked(mockPrisma.device.create).mockResolvedValueOnce(fakeDevice);
      vi.mocked(mockPrisma.refreshToken.create).mockResolvedValueOnce({
        id: 'rt-002',
        device_id: fakeDevice.id,
        token: 'refresh-token-manager',
        expires_at: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000),
        created_at: new Date(),
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: { device_name: '管理员设备', role: 'manager', fcm_token: 'fcm-manager-token' },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().data.device_id).toBe(fakeDevice.id);
    });

    it('缺少必填字段 → 400', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: { device_name: '只填了名字' },
      });
      expect(res.statusCode).toBe(400);
    });

    it('role 字段值无效 → 400', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: { device_name: 'Test', role: 'superuser', fcm_token: 'token' },
      });
      expect(res.statusCode).toBe(400);
    });
  });

  // ── POST /api/v1/auth/token/refresh ─────────────────────────

  describe('POST /api/v1/auth/token/refresh', () => {
    it('有效 refresh_token → 返回新 access_token 和 refresh_token', async () => {
      const fakeDevice = {
        id: 'device-client-001',
        name: '小明的手机',
        role: 'client' as const,
        fcm_token: 'fcm-client-token',
        manager_fcm_token: null,
        report_mode: 'auto' as const,
        report_interval: 60,
        created_at: new Date(),
        updated_at: new Date(),
      };
      vi.mocked(mockPrisma.refreshToken.findUnique).mockResolvedValueOnce({
        id: 'rt-001',
        device_id: fakeDevice.id,
        token: 'old-refresh-token',
        expires_at: new Date(Date.now() + 1000 * 60 * 60),
        created_at: new Date(),
        device: fakeDevice,
      } as any);
      vi.mocked(mockPrisma.refreshToken.delete).mockResolvedValueOnce({} as any);
      vi.mocked(mockPrisma.refreshToken.create).mockResolvedValueOnce({
        id: 'rt-003',
        device_id: fakeDevice.id,
        token: 'new-refresh-token',
        expires_at: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000),
        created_at: new Date(),
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/token/refresh',
        payload: { refresh_token: 'old-refresh-token' },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('access_token');
      expect(body.data).toHaveProperty('refresh_token');
    });

    it('无效 refresh_token → 401', async () => {
      vi.mocked(mockPrisma.refreshToken.findUnique).mockResolvedValueOnce(null);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/token/refresh',
        payload: { refresh_token: 'invalid-token' },
      });

      expect(res.statusCode).toBe(401);
      expect(res.json().code).toBe(401);
    });

    it('已过期 refresh_token → 401', async () => {
      vi.mocked(mockPrisma.refreshToken.findUnique).mockResolvedValueOnce({
        id: 'rt-expired',
        device_id: 'device-001',
        token: 'expired-token',
        expires_at: new Date(Date.now() - 1000), // 已过期
        created_at: new Date(),
        device: {},
      } as any);
      vi.mocked(mockPrisma.refreshToken.delete).mockResolvedValueOnce({} as any);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/token/refresh',
        payload: { refresh_token: 'expired-token' },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  // ── GET /api/v1/device/config ────────────────────────────────

  describe('GET /api/v1/device/config', () => {
    it('有效 JWT → 返回设备配置', async () => {
      vi.mocked(mockPrisma.device.findUnique).mockResolvedValueOnce({
        id: 'device-client-001',
        report_mode: 'auto',
        report_interval: 60,
      } as any);

      const token = signTestToken(app, { device_id: 'device-client-001', role: 'client' });
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/device/config',
        headers: { authorization: `Bearer ${token}` },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('mode');
      expect(body.data).toHaveProperty('interval');
    });

    it('无 JWT → 401', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/device/config' });
      expect(res.statusCode).toBe(401);
    });
  });
});
