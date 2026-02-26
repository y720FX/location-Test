import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp, mockPrisma, mockRedis, signTestToken } from './helpers/buildApp';

describe('Location Routes', () => {
  let app: FastifyInstance;
  let clientToken: string;
  let managerToken: string;

  beforeAll(async () => {
    app = await buildTestApp();
    clientToken = signTestToken(app, { device_id: 'device-client-001', role: 'client' });
    managerToken = signTestToken(app, { device_id: 'device-manager-001', role: 'manager' });
  });

  afterAll(async () => {
    await app.close();
  });

  // ── POST /api/v1/location/report ─────────────────────────────

  describe('POST /api/v1/location/report', () => {
    it('客户端正常上报位置 → 返回 200 和设备配置', async () => {
      vi.mocked(mockPrisma.location.create).mockResolvedValueOnce({
        id: BigInt(1),
        device_id: 'device-client-001',
        lat: 31.2304,
        lng: 121.4737,
        accuracy: 10,
        speed: null,
        altitude: null,
        address: null,
        is_sos: false,
        source: 'auto',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.device.findUnique).mockResolvedValueOnce({
        id: 'device-client-001',
        report_mode: 'auto',
        report_interval: 60,
      } as any);
      vi.mocked(mockPrisma.location.update).mockResolvedValueOnce({} as any);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/report',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: {
          lat: 31.2304,
          lng: 121.4737,
          accuracy: 10,
          timestamp: new Date().toISOString(),
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('config');
      expect(body.data.config).toHaveProperty('mode');
      expect(body.data.config).toHaveProperty('interval');
    });

    it('无 JWT → 401', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/report',
        payload: { lat: 31.2, lng: 121.4, accuracy: 10, timestamp: new Date().toISOString() },
      });
      expect(res.statusCode).toBe(401);
    });

    it('manager 调用客户端接口 → 403', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/report',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { lat: 31.2, lng: 121.4, accuracy: 10, timestamp: new Date().toISOString() },
      });
      expect(res.statusCode).toBe(403);
    });

    it('lat 超出范围 → 400', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/report',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { lat: 200, lng: 121.4, accuracy: 10, timestamp: new Date().toISOString() },
      });
      expect(res.statusCode).toBe(400);
    });

    it('缺少必填字段 → 400', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/report',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { lat: 31.2, lng: 121.4 }, // 缺少 accuracy 和 timestamp
      });
      expect(res.statusCode).toBe(400);
    });
  });

  // ── POST /api/v1/location/sos ─────────────────────────────────

  describe('POST /api/v1/location/sos', () => {
    it('SOS 上报成功 → 返回 sos_id', async () => {
      // incr 返回 1 (未超限)
      vi.mocked(mockRedis.incr).mockResolvedValueOnce(1);
      vi.mocked(mockPrisma.location.create).mockResolvedValueOnce({
        id: BigInt(2),
        device_id: 'device-client-001',
        lat: 31.2304,
        lng: 121.4737,
        accuracy: 15,
        speed: null,
        altitude: null,
        address: null,
        is_sos: true,
        source: 'sos',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.sosEvent.create).mockResolvedValueOnce({
        id: 'sos-event-001',
        device_id: 'device-client-001',
        lat: 31.2304,
        lng: 121.4737,
        address: null,
        acknowledged_at: null,
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.deviceBinding.findMany).mockResolvedValueOnce([]);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/sos',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { lat: 31.2304, lng: 121.4737, accuracy: 15, timestamp: new Date().toISOString() },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('sos_id');
    });

    it('SOS 超过限流（60秒内超3次）→ 429', async () => {
      vi.mocked(mockRedis.incr).mockResolvedValueOnce(4); // 超过 3 次

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/sos',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { lat: 31.2, lng: 121.4, accuracy: 10, timestamp: new Date().toISOString() },
      });
      expect(res.statusCode).toBe(429);
    });

    it('无认证 → 401', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/sos',
        payload: { lat: 31.2, lng: 121.4, accuracy: 10, timestamp: new Date().toISOString() },
      });
      expect(res.statusCode).toBe(401);
    });
  });

  // ── GET /api/v1/location/latest ──────────────────────────────

  describe('GET /api/v1/location/latest', () => {
    it('管理端获取已绑定设备的最新位置 → 200', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockRedis.get).mockResolvedValueOnce(
        JSON.stringify({ lat: 31.23, lng: 121.47, accuracy: 10, source: 'auto', created_at: new Date().toISOString() }),
      );

      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/latest?device_id=device-client-001',
        headers: { authorization: `Bearer ${managerToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('lat');
      expect(body.data).toHaveProperty('lng');
    });

    it('管理端查询未绑定设备 → 403', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce(null);

      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/latest?device_id=device-other-001',
        headers: { authorization: `Bearer ${managerToken}` },
      });
      expect(res.statusCode).toBe(403);
    });

    it('缺少 device_id 参数 → 400', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/latest',
        headers: { authorization: `Bearer ${managerToken}` },
      });
      expect(res.statusCode).toBe(400);
    });

    it('client 角色无法访问此接口 → 403', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/latest?device_id=device-client-001',
        headers: { authorization: `Bearer ${clientToken}` },
      });
      expect(res.statusCode).toBe(403);
    });

    it('Redis 缓存未命中时从数据库查询', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockRedis.get).mockResolvedValueOnce(null); // 缓存未命中
      vi.mocked(mockPrisma.location.findFirst).mockResolvedValueOnce({
        id: BigInt(1),
        device_id: 'device-client-001',
        lat: 31.23,
        lng: 121.47,
        accuracy: 10,
        address: '上海市黄浦区',
        source: 'auto',
        is_sos: false,
        speed: null,
        altitude: null,
        created_at: new Date(),
      });

      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/latest?device_id=device-client-001',
        headers: { authorization: `Bearer ${managerToken}` },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().data.address).toBe('上海市黄浦区');
    });
  });

  // ── GET /api/v1/location/history ─────────────────────────────

  describe('GET /api/v1/location/history', () => {
    it('管理端获取历史轨迹 → 200 含 points 数组', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.location.findMany).mockResolvedValueOnce([
        { id: BigInt(1), device_id: 'device-client-001', lat: 31.23, lng: 121.47, accuracy: 10, address: null, source: 'auto', is_sos: false, speed: null, altitude: null, created_at: new Date() },
        { id: BigInt(2), device_id: 'device-client-001', lat: 31.24, lng: 121.48, accuracy: 12, address: null, source: 'auto', is_sos: false, speed: null, altitude: null, created_at: new Date() },
      ] as any);

      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/history?device_id=device-client-001&date=2026-02-26',
        headers: { authorization: `Bearer ${managerToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('points');
      expect(body.data.points).toHaveLength(2);
      expect(body.data).toHaveProperty('total_count', 2);
    });

    it('未绑定设备 → 403', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce(null);
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/location/history?device_id=other-device',
        headers: { authorization: `Bearer ${managerToken}` },
      });
      expect(res.statusCode).toBe(403);
    });
  });

  // ── POST /api/v1/location/pull ───────────────────────────────

  describe('POST /api/v1/location/pull', () => {
    it('管理端主动拉取 → 返回 request_id', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce({
        id: 'binding-001',
        client_id: 'device-client-001',
        manager_id: 'device-manager-001',
        created_at: new Date(),
      });
      vi.mocked(mockPrisma.device.findUnique).mockResolvedValueOnce({
        id: 'device-client-001',
        fcm_token: 'fcm-client-token',
      } as any);

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/pull',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001' },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(0);
      expect(body.data).toHaveProperty('request_id');
      expect(typeof body.data.request_id).toBe('string');
    });

    it('未绑定设备 → 403', async () => {
      vi.mocked(mockPrisma.deviceBinding.findFirst).mockResolvedValueOnce(null);
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/pull',
        headers: { authorization: `Bearer ${managerToken}` },
        payload: { device_id: 'device-client-001' },
      });
      expect(res.statusCode).toBe(403);
    });

    it('client 无法调用此接口 → 403', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/location/pull',
        headers: { authorization: `Bearer ${clientToken}` },
        payload: { device_id: 'device-client-001' },
      });
      expect(res.statusCode).toBe(403);
    });
  });
});
