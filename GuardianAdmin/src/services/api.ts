import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { storage, STORAGE_KEYS, API_BASE_URL } from '@utils/constants';
import type {
  ApiResponse,
  DeviceConfig,
  DeviceStatus,
  HistoryTrackResponse,
} from '@appTypes/index';

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = storage.getString(STORAGE_KEYS.AUTH_TOKEN);
  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (deviceId) config.headers['X-Device-ID'] = deviceId;
  return config;
});

http.interceptors.response.use(
  (res: AxiosResponse) => res,
  (error: AxiosError) => {
    console.warn('[AdminAPI Error]', error.message);
    return Promise.reject(error);
  },
);

// ─── 认证 API ────────────────────────────────────────────────
export const authApi = {
  /** 设备注册，返回 device_id、access_token、refresh_token */
  register: (payload: { device_name: string; role: 'client' | 'manager'; fcm_token: string }) =>
    http.post<ApiResponse<{ device_id: string; access_token: string; refresh_token: string }>>(
      '/api/v1/auth/register',
      payload,
    ),

  /** 刷新 access_token */
  refreshToken: (refresh_token: string) =>
    http.post<ApiResponse<{ access_token: string; refresh_token: string }>>(
      '/api/v1/auth/token/refresh',
      { refresh_token },
    ),
};

// ─── 管理端 API ──────────────────────────────────────────────
export const adminApi = {
  /** 获取最新位置 */
  getLatestLocation: (device_id: string) =>
    http.get<ApiResponse<DeviceStatus>>('/api/v1/location/latest', {
      params: { device_id },
    }),

  /** 获取历史轨迹 */
  getHistory: (device_id: string, date: string) =>
    http.get<ApiResponse<HistoryTrackResponse>>('/api/v1/location/history', {
      params: { device_id, date },
    }),

  /** 主动拉取位置（手动模式） */
  pullLocation: (device_id: string) =>
    http.post<ApiResponse<{ request_id: string }>>('/api/v1/location/pull', { device_id }),

  /** 更新设备配置 */
  updateDeviceConfig: (payload: {
    device_id: string;
    mode?: DeviceConfig['mode'];
    interval?: number;
  }) => http.patch<ApiResponse<DeviceConfig>>('/api/v1/device/config', payload),

  /** 绑定客户端设备 */
  bindDevice: (client_id: string) =>
    http.post<ApiResponse<{ binding_id: string }>>('/api/v1/device/bind', { client_id }),

  /** 确认处理 SOS */
  acknowledgeSOS: (sos_id: string, device_id: string) =>
    http.post<ApiResponse<{ sos_id: string }>>('/api/v1/sos/acknowledge', { sos_id, device_id }),
};
