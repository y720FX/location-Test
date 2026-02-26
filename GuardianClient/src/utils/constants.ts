import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV({ id: 'guardian-client' });

export const STORAGE_KEYS = {
  DEVICE_ID: 'device_id',
  AUTH_TOKEN: 'auth_token',
  DEVICE_CONFIG: 'device_config',
  PERMISSION_LOCATION_ASKED: 'permission_location_asked',
} as const;

// TODO: 在 App 启动或登录成功后，将后端分配的 deviceId 和 authToken 写入 storage：
// storage.set(STORAGE_KEYS.DEVICE_ID, 'your_device_id_from_backend');
// storage.set(STORAGE_KEYS.AUTH_TOKEN, 'your_jwt_token_from_backend');
// 所有 API 请求会自动从 storage 读取并附加到请求头。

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
