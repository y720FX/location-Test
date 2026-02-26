import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV({ id: 'guardian-admin' });

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  DEVICE_ID: 'device_id',
  PERMISSION_NOTIFICATION_ASKED: 'permission_notification_asked',
} as const;

/**
 * 后端接口根地址
 * 通过环境变量 API_BASE_URL 注入，打包时由 babel-plugin-transform-inline-environment-variables 内联。
 * 本地调试：在 .env 中设置 API_BASE_URL=http://192.168.x.x:3000（真机用局域网 IP）
 * 生产环境：CI/CD 构建时设置 API_BASE_URL=https://your-app.railway.app
 */
export const API_BASE_URL: string =
  process.env.API_BASE_URL ?? 'http://localhost:3000';

/**
 * WebSocket 地址
 * 生产环境示例：wss://your-app.railway.app/ws/location
 */
export const WS_BASE_URL: string =
  process.env.WS_BASE_URL ?? 'ws://localhost:3000/ws/location';

/** WebSocket 降级轮询间隔（毫秒） */
export const POLLING_INTERVAL_MS = 30_000;

/** 手动查询超时（毫秒） */
export const MANUAL_PULL_TIMEOUT_MS = 15_000;

/** 低精度阈值（米） */
export const LOW_ACCURACY_THRESHOLD = 100;
