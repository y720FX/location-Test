import type { PrismaClient } from '@prisma/client';
import type Redis from 'ioredis';
import type { WsManager } from '../services/wsManager';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
    redis: Redis;
    wsManager: WsManager;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { device_id: string; role: 'client' | 'manager' };
    user: { device_id: string; role: 'client' | 'manager' };
  }
}
