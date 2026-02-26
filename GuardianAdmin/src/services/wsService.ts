import { storage, STORAGE_KEYS, WS_BASE_URL } from '@utils/constants';
import type { WSMessage, LocationPoint, SOSEvent } from '@appTypes/index';

type LocationUpdateHandler = (point: LocationPoint) => void;
type SOSAlertHandler = (event: SOSEvent) => void;
type ConnectionStatusHandler = (connected: boolean) => void;

const PING_INTERVAL_MS = 30_000;

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectAttempts = 0;
  private readonly MAX_RECONNECTS = 5;

  private onLocation?: LocationUpdateHandler;
  private onSOS?: SOSAlertHandler;
  private onStatus?: ConnectionStatusHandler;

  connect(
    deviceId: string,
    handlers: {
      onLocation: LocationUpdateHandler;
      onSOS: SOSAlertHandler;
      onStatus: ConnectionStatusHandler;
    },
  ) {
    this.onLocation = handlers.onLocation;
    this.onSOS = handlers.onSOS;
    this.onStatus = handlers.onStatus;

    const token = storage.getString(STORAGE_KEYS.AUTH_TOKEN) ?? '';
    const url = `${WS_BASE_URL}?token=${token}&device_id=${deviceId}`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.onStatus?.(true);
      console.log('[WS] 连接成功');
      this.startPing();
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as WSMessage;
        this.handleMessage(msg);
      } catch (e) {
        console.warn('[WS] 消息解析失败', e);
      }
    };

    this.ws.onerror = (e) => {
      console.warn('[WS] 错误', e);
    };

    this.ws.onclose = () => {
      this.stopPing();
      this.onStatus?.(false);
      console.log('[WS] 连接断开，尝试重连…');
      this.scheduleReconnect(deviceId);
    };
  }

  private handleMessage(msg: WSMessage) {
    switch (msg.type) {
      case 'location_update':
      case 'location_snapshot':
        this.onLocation?.(msg.data as LocationPoint);
        break;
      case 'sos_alert':
      case 'sos' as WSMessage['type']:
        this.onSOS?.(msg.data as SOSEvent);
        break;
      default:
        break;
    }
  }

  private startPing() {
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, PING_INTERVAL_MS);
  }

  private stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(deviceId: string) {
    if (this.reconnectAttempts >= this.MAX_RECONNECTS) {
      console.warn('[WS] 已达最大重连次数，降级为轮询');
      return;
    }
    const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      if (this.onLocation && this.onSOS && this.onStatus) {
        this.connect(deviceId, {
          onLocation: this.onLocation,
          onSOS: this.onSOS,
          onStatus: this.onStatus,
        });
      }
    }, delay);
  }

  disconnect() {
    this.stopPing();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectAttempts = this.MAX_RECONNECTS;
    this.ws?.close();
    this.ws = null;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

export const wsService = new WebSocketService();
