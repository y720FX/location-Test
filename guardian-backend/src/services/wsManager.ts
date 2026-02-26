import type { WebSocket } from 'ws';

interface WsClient {
  socket: WebSocket;
  deviceId: string;
  managerId: string;
  lastPing: number;
}

export class WsManager {
  /** device_id → 订阅该设备的所有 manager WS 连接 */
  private subs = new Map<string, Set<WsClient>>();
  /** manager_id → WsClient（用于超时断开等逆向查找） */
  private clients = new Map<string, WsClient>();

  subscribe(deviceId: string, managerId: string, socket: WebSocket): WsClient {
    const client: WsClient = { socket, deviceId, managerId, lastPing: Date.now() };
    if (!this.subs.has(deviceId)) {
      this.subs.set(deviceId, new Set());
    }
    this.subs.get(deviceId)!.add(client);
    this.clients.set(managerId, client);
    return client;
  }

  unsubscribe(deviceId: string, managerId: string) {
    const client = this.clients.get(managerId);
    if (client) {
      this.subs.get(deviceId)?.delete(client);
      this.clients.delete(managerId);
    }
  }

  updatePing(managerId: string) {
    const client = this.clients.get(managerId);
    if (client) client.lastPing = Date.now();
  }

  broadcast(deviceId: string, message: object) {
    const msg = JSON.stringify(message);
    this.subs.get(deviceId)?.forEach((client) => {
      if (client.socket.readyState === 1 /* OPEN */) {
        client.socket.send(msg);
      }
    });
  }

  /** 向指定 manager 的 WS 连接发送消息 */
  sendToManager(managerId: string, message: object) {
    const client = this.clients.get(managerId);
    if (client && client.socket.readyState === 1) {
      client.socket.send(JSON.stringify(message));
    }
  }

  getSubscriberCount(deviceId: string): number {
    return this.subs.get(deviceId)?.size ?? 0;
  }
}
