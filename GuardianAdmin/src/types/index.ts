// ─── 上报模式 ───────────────────────────────────────────────
export type ReportMode = 'auto' | 'manual' | 'paused';

// ─── 设备配置 ────────────────────────────────────────────────
export interface DeviceConfig {
  mode: ReportMode;
  interval: number;
}

// ─── 位置数据点 ───────────────────────────────────────────────
export interface LocationPoint {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
  address?: string;
}

// ─── 设备最新状态（实时地图用） ──────────────────────────────
export interface DeviceStatus {
  deviceId: string;
  deviceName: string;
  location: LocationPoint;
  mode: ReportMode;
  avatarUrl?: string;
}

// ─── 历史轨迹响应 ────────────────────────────────────────────
export interface HistoryTrackResponse {
  deviceId: string;
  date: string;
  points: LocationPoint[];
}

// ─── SOS 事件 ────────────────────────────────────────────────
export interface SOSEvent {
  sosId: string;
  deviceId: string;
  deviceName: string;
  location: LocationPoint;
  phone?: string;
  triggeredAt: number;
}

// ─── WebSocket 消息 ──────────────────────────────────────────
export type WSMessageType = 'location_update' | 'location_snapshot' | 'sos' | 'sos_alert' | 'config_updated' | 'pull_result' | 'pull_timeout';

export interface WSMessage<T = unknown> {
  type: WSMessageType;
  data: T;
}

// ─── 服务器通用响应 ──────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

// ─── 导航路由类型 ────────────────────────────────────────────
export type RootTabParamList = {
  Map: undefined;
  History: undefined;
  Control: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
};
