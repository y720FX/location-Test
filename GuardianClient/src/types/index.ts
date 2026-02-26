// ─── 上报模式 ───────────────────────────────────────────────
export type ReportMode = 'auto' | 'manual' | 'paused';

// ─── 设备配置（服务器下发） ──────────────────────────────────
export interface DeviceConfig {
  mode: ReportMode;
  /** 自动上报间隔，单位分钟，仅 mode=auto 时有效 */
  interval: number;
}

// ─── 位置数据 ────────────────────────────────────────────────
export interface LocationData {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
  address?: string;
}

// ─── 上报位置请求体 ──────────────────────────────────────────
export interface ReportLocationPayload {
  lat: number;
  lng: number;
  accuracy: number;
  deviceId: string;
  timestamp: number;
}

// ─── SOS 请求体 ──────────────────────────────────────────────
export interface SOSPayload {
  lat: number;
  lng: number;
  deviceId: string;
  timestamp: number;
}

// ─── 服务器通用响应 ──────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
  config?: Partial<DeviceConfig>;
}

// ─── FCM 消息类型 ────────────────────────────────────────────
export type FCMMessageType = 'config_updated' | 'sos_trigger';

export interface FCMPayload {
  type: FCMMessageType;
  deviceId: string;
  [key: string]: unknown;
}

// ─── GPS 信号强度等级 ─────────────────────────────────────────
export type SignalLevel = 'good' | 'fair' | 'poor';

export function getSignalLevel(accuracy: number): SignalLevel {
  if (accuracy <= 20) return 'good';
  if (accuracy <= 100) return 'fair';
  return 'poor';
}
