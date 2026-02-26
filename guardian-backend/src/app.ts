import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyJwt from '@fastify/jwt';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyWebSocket from '@fastify/websocket';
import type { PrismaClient } from '@prisma/client';
import type Redis from 'ioredis';
import { WsManager } from './services/wsManager';
import authRoutes from './routes/auth';
import locationRoutes from './routes/location';
import deviceRoutes from './routes/device';
import wsRoutes from './routes/ws';

export interface AppDeps {
  prisma: PrismaClient;
  redis: Redis;
  wsManager?: WsManager;
  jwtPrivateKey: string;
  jwtPublicKey: string;
}

export interface AppOptions extends FastifyServerOptions {
  disableRateLimit?: boolean;
}

export async function buildApp(deps: AppDeps, opts: AppOptions = {}): Promise<FastifyInstance> {
  const { disableRateLimit, ...fastifyOpts } = opts;

  const app = Fastify({
    logger: fastifyOpts.logger ?? { level: 'info' },
    ...fastifyOpts,
  });

  const wsManager = deps.wsManager ?? new WsManager();

  // 注册依赖到 Fastify 实例
  app.decorate('prisma', deps.prisma);
  app.decorate('redis', deps.redis);
  app.decorate('wsManager', wsManager);

  // CORS
  await app.register(fastifyCors, { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] });

  // JWT — RS256 非对称签名
  await app.register(fastifyJwt, {
    secret: {
      private: deps.jwtPrivateKey,
      public: deps.jwtPublicKey,
    },
    sign: { algorithm: 'RS256' },
    verify: { algorithms: ['RS256'] },
  });

  // Rate Limiting（测试模式下可关闭）
  if (!disableRateLimit) {
    await app.register(fastifyRateLimit, {
      max: 60,
      timeWindow: '1 minute',
      keyGenerator: (req) => req.headers['x-device-id'] as string ?? req.ip,
    });
  }

  // WebSocket 支持
  await app.register(fastifyWebSocket);

  // 全局错误处理
  app.setErrorHandler((err, _req, reply) => {
    app.log.error(err);
    const statusCode = err.statusCode ?? 500;
    reply.code(statusCode).send({
      code: statusCode,
      message: err.message ?? 'Internal Server Error',
      data: null,
    });
  });

  // 健康检查端点（Railway healthcheck）
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  // 路由注册
  await app.register(authRoutes, { prefix: '/api/v1' });
  await app.register(locationRoutes, { prefix: '/api/v1' });
  await app.register(deviceRoutes, { prefix: '/api/v1' });
  await app.register(wsRoutes);

  return app;
}
