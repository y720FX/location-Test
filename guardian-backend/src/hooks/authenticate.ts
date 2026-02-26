import type { FastifyReply, FastifyRequest } from 'fastify';

/** 要求请求方持有有效 JWT */
export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch {
    reply.code(401).send({ code: 401, message: 'Unauthorized', data: null });
  }
}

/** 要求请求方 role === 'client' */
export async function requireClient(req: FastifyRequest, reply: FastifyReply) {
  await requireAuth(req, reply);
  if (req.user?.role !== 'client') {
    reply.code(403).send({ code: 403, message: 'Forbidden: client role required', data: null });
  }
}

/** 要求请求方 role === 'manager' */
export async function requireManager(req: FastifyRequest, reply: FastifyReply) {
  await requireAuth(req, reply);
  if (req.user?.role !== 'manager') {
    reply.code(403).send({ code: 403, message: 'Forbidden: manager role required', data: null });
  }
}
