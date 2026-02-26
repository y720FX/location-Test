import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { SocketStream } from '@fastify/websocket';
import type { RawData } from 'ws';

const HEARTBEAT_TIMEOUT_MS = 60 * 1000; // 60 秒无心跳则断开

export default async function wsRoutes(app: FastifyInstance) {
  /**
   * GET /ws/location
   * Query: token (JWT), device_id (要订阅的客户端设备 ID)
   * 仅 role=manager 的 JWT 可连接
   */
  app.get<{ Querystring: { token?: string; device_id?: string } }>(
    '/ws/location',
    { websocket: true },
    async (connection: SocketStream, req: FastifyRequest) => {
      const query = (req.query ?? {}) as { token?: string; device_id?: string };
      const { token, device_id } = query;
      const socket = connection.socket;

      // 验证 token 参数
      if (!token || !device_id) {
        socket.close(4001, 'Missing token or device_id');
        return;
      }

      // 验证 JWT
      let payload: { device_id: string; role: string };
      try {
        payload = app.jwt.verify<{ device_id: string; role: string }>(token);
      } catch {
        socket.close(4001, 'Invalid token');
        return;
      }

      if (payload.role !== 'manager') {
        socket.close(4003, 'Forbidden: manager role required');
        return;
      }

      const managerId = payload.device_id;

      // 订阅设备
      app.wsManager.subscribe(device_id, managerId, socket);

      // 推送最新位置快照
      try {
        const cached = await app.redis.get(`latest:${device_id}`);
        if (cached) {
          socket.send(JSON.stringify({ type: 'location_snapshot', data: JSON.parse(cached) }));
        }
      } catch {
        // 忽略推送快照失败
      }

      // 心跳超时检测
      let heartbeatTimer: ReturnType<typeof setTimeout> = setTimeout(() => {
        socket.close(4008, 'Heartbeat timeout');
      }, HEARTBEAT_TIMEOUT_MS);

      socket.on('message', (raw: RawData) => {
        try {
          const msg = JSON.parse(raw.toString()) as { type?: string };
          if (msg.type === 'ping') {
            clearTimeout(heartbeatTimer);
            heartbeatTimer = setTimeout(() => {
              socket.close(4008, 'Heartbeat timeout');
            }, HEARTBEAT_TIMEOUT_MS);
            app.wsManager.updatePing(managerId);
            socket.send(JSON.stringify({ type: 'pong' }));
          }
        } catch {
          // 忽略无法解析的消息
        }
      });

      socket.on('close', () => {
        clearTimeout(heartbeatTimer);
        app.wsManager.unsubscribe(device_id, managerId);
      });

      socket.on('error', () => {
        clearTimeout(heartbeatTimer);
        app.wsManager.unsubscribe(device_id, managerId);
      });
    },
  );
}
