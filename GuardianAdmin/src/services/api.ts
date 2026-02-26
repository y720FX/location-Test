import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { storage, STORAGE_KEYS, BASE_URLS, ENV } from '@utils/constants';
import type {
  ApiResponse,
  DeviceConfig,
  DeviceStatus,
  HistoryTrackResponse,
  LocationPoint,
} from '@appTypes/index';

export const http = axios.create({
  baseURL: BASE_URLS[ENV] ?? BASE_URLS.development,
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

// ─── 管理端 API ──────────────────────────────────────────────
export const adminApi = {
  /** 获取最新位置 */
  getLatestLocation: (deviceId: string) =>
    http.get<ApiResponse<DeviceStatus>>('/api/location/latest', {
      params: { deviceId },
    }),

  /** 获取历史轨迹 */
  getHistory: (deviceId: string, date: string) =>
    http.get<ApiResponse<HistoryTrackResponse>>('/api/location/history', {
      params: { deviceId, date },
    }),

  /** 主动拉取位置（手动模式） */
  pullLocation: (deviceId: string) =>
    http.post<ApiResponse<LocationPoint>>('/api/location/pull', { deviceId }),

  /** 获取设备配置 */
  getDeviceConfig: (deviceId: string) =>
    http.get<ApiResponse<DeviceConfig>>('/api/device/config', {
      params: { deviceId },
    }),

  /** 更新设备配置 */
  updateDeviceConfig: (payload: {
    deviceId: string;
    mode: DeviceConfig['mode'];
    interval: number;
  }) => http.patch<ApiResponse<DeviceConfig>>('/api/device/config', payload),

  /** 确认处理 SOS */
  acknowledgeSOS: (sosId: string, deviceId: string) =>
    http.post<ApiResponse>('/api/sos/acknowledge', { sosId, deviceId }),
};
