import crypto from 'crypto';
import { vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@prisma/client';
import type Redis from 'ioredis';
import { buildApp } from '../../src/app';
import { WsManager } from '../../src/services/wsManager';

// ─── 生成测试用 RS256 密钥对 ───────────────────────────────────
const { privateKey: TEST_PRIVATE_KEY, publicKey: TEST_PUBLIC_KEY } =
  crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

export { TEST_PRIVATE_KEY, TEST_PUBLIC_KEY };

// ─── Mock Prisma Client ───────────────────────────────────────
export const mockPrisma = {
  device: {
    create: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  location: {
    create: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  sosEvent: {
    create: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  refreshToken: {
    create: vi.fn(),
    findUnique: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  deviceBinding: {
    create: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    deleteMany: vi.fn(),
  },
} as unknown as PrismaClient;

// ─── Mock Redis Client ────────────────────────────────────────
export const mockRedis = {
  get: vi.fn().mockResolvedValue(null),
  set: vi.fn().mockResolvedValue('OK'),
  setex: vi.fn().mockResolvedValue('OK'),
  del: vi.fn().mockResolvedValue(1),
  incr: vi.fn().mockResolvedValue(1),
  expire: vi.fn().mockResolvedValue(1),
  pipeline: vi.fn(),
  disconnect: vi.fn(),
} as unknown as Redis;

// ─── 构建测试 App 实例 ────────────────────────────────────────
export async function buildTestApp(): Promise<FastifyInstance> {
  const app = await buildApp(
    {
      prisma: mockPrisma,
      redis: mockRedis,
      wsManager: new WsManager(),
      jwtPrivateKey: TEST_PRIVATE_KEY,
      jwtPublicKey: TEST_PUBLIC_KEY,
    },
    {
      logger: false,
      disableRateLimit: true,
    },
  );
  return app;
}

/** 生成测试用 JWT */
export function signTestToken(
  app: FastifyInstance,
  payload: { device_id: string; role: 'client' | 'manager' },
) {
  return app.jwt.sign(payload, { expiresIn: '1h' });
}
