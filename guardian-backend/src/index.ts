import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { buildApp } from './app';

const requiredEnvVars = ['DATABASE_URL', 'REDIS_URL', 'JWT_PRIVATE_KEY', 'JWT_PUBLIC_KEY'];
for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL!);

async function main() {
  const jwtPrivateKey = Buffer.from(process.env.JWT_PRIVATE_KEY!, 'base64').toString('utf-8');
  const jwtPublicKey = Buffer.from(process.env.JWT_PUBLIC_KEY!, 'base64').toString('utf-8');

  const app = await buildApp(
    { prisma, redis, jwtPrivateKey, jwtPublicKey },
    { logger: { level: process.env.LOG_LEVEL ?? 'info' } },
  );

  const port = parseInt(process.env.PORT ?? '3000', 10);
  const host = process.env.HOST ?? '0.0.0.0';

  try {
    await app.listen({ port, host });
    console.log(`Guardian Backend running on ${host}:${port}`);
  } catch (err) {
    app.log.error(err);
    await prisma.$disconnect();
    redis.disconnect();
    process.exit(1);
  }

  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal}, shutting down...`);
    await app.close();
    await prisma.$disconnect();
    redis.disconnect();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main();
