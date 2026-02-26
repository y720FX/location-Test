import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV({ id: 'guardian-client' });

export const STORAGE_KEYS = {
  DEVICE_ID: 'device_id',
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  DEVICE_CONFIG: 'device_config',
  PERMISSION_LOCATION_ASKED: 'permission_location_asked',
} as const;

/**
 * 后端接口根地址
 * 通过环境变量 API_BASE_URL 注入，打包时由 babel-plugin-transform-inline-environment-variables 内联。
 * 本地调试：在 .env 中设置 API_BASE_URL=http://192.168.x.x:3000（真机用局域网 IP）
 * 生产环境：CI/CD 构建时设置 API_BASE_URL=https://your-app.railway.app
 */
export const API_BASE_URL: string =
  process.env.API_BASE_URL ?? 'http://localhost:3000';

export const WS_BASE_URL: string =
  process.env.WS_BASE_URL ?? 'ws://localhost:3000/ws/location';

/** 超过此精度阈值显示橙色低精度警告（单位：米） */
export const LOW_ACCURACY_THRESHOLD = 100;

/** 自动模式下超过此时长无更新显示警告（毫秒） */
export const NO_UPDATE_TIMEOUT_MS = 5 * 60 * 1000;

/** SOS 按钮冷却时间（毫秒） */
export const SOS_COOLDOWN_MS = 3000;

/** 手动查询超时（毫秒） */
export const MANUAL_PULL_TIMEOUT_MS = 15000;

/** WebSocket 降级轮询间隔（毫秒） */
export const POLLING_INTERVAL_MS = 30000;
