import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV({ id: 'guardian-admin' });

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  DEVICE_ID: 'device_id',
  PERMISSION_NOTIFICATION_ASKED: 'permission_notification_asked',
} as const;

export const BASE_URLS: Record<string, string> = {
  development: 'http://localhost:3000',
  staging: 'https://staging-api.guardian.app',
  production: 'https://api.guardian.app',
};

export const WS_URLS: Record<string, string> = {
  development: 'ws://localhost:3000/ws/location',
  staging: 'wss://staging-api.guardian.app/ws/location',
  production: 'wss://api.guardian.app/ws/location',
};

export const ENV = (process.env.APP_ENV ?? 'development') as string;

/** WebSocket 降级轮询间隔（毫秒） */
export const POLLING_INTERVAL_MS = 30_000;

/** 手动查询超时（毫秒） */
export const MANUAL_PULL_TIMEOUT_MS = 15_000;

/** 低精度阈值（米） */
export const LOW_ACCURACY_THRESHOLD = 100;
