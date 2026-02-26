import { storage, STORAGE_KEYS, WS_URLS, ENV } from '@utils/constants';
import type { WSMessage, LocationPoint, SOSEvent } from '@appTypes/index';

type LocationUpdateHandler = (point: LocationPoint) => void;
type SOSAlertHandler = (event: SOSEvent) => void;
type ConnectionStatusHandler = (connected: boolean) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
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
    const url = `${WS_URLS[ENV] ?? WS_URLS.development}?token=${token}&deviceId=${deviceId}`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.onStatus?.(true);
      console.log('[WS] 连接成功');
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
      this.onStatus?.(false);
      console.log('[WS] 连接断开，尝试重连…');
      this.scheduleReconnect(deviceId);
    };
  }

  private handleMessage(msg: WSMessage) {
    switch (msg.type) {
      case 'location_update':
        this.onLocation?.(msg.data as LocationPoint);
        break;
      case 'sos_alert':
        this.onSOS?.(msg.data as SOSEvent);
        break;
      default:
        break;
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
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectAttempts = this.MAX_RECONNECTS; // 阻止自动重连
    this.ws?.close();
    this.ws = null;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

export const wsService = new WebSocketService();
