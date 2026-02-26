import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { storage, STORAGE_KEYS, API_BASE_URL } from '@utils/constants';
import type {
  ApiResponse,
  DeviceConfig,
  ReportLocationPayload,
  SOSPayload,
} from '@appTypes/index';

// ─── Axios 实例 ──────────────────────────────────────────────
export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// 请求拦截：自动附加 token 和 deviceId
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = storage.getString(STORAGE_KEYS.AUTH_TOKEN);
  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (deviceId) config.headers['X-Device-ID'] = deviceId;
  return config;
});

// 响应拦截：统一错误处理
http.interceptors.response.use(
  (res: AxiosResponse) => res,
  (error: AxiosError) => {
    console.warn('[API Error]', error.message);
    return Promise.reject(error);
  },
);

// ─── 认证 API ────────────────────────────────────────────────
export const authApi = {
  /** 设备首次注册，返回 device_id、access_token、refresh_token */
  register: (payload: { device_name: string; fcm_token: string }) =>
    http.post<ApiResponse<{ device_id: string; access_token: string; refresh_token: string }>>(
      '/api/v1/auth/register',
      { ...payload, role: 'client' },
    ),

  /** 刷新 access_token */
  refreshToken: (refresh_token: string) =>
    http.post<ApiResponse<{ access_token: string; refresh_token: string }>>(
      '/api/v1/auth/token/refresh',
      { refresh_token },
    ),
};

// ─── 客户端 API ──────────────────────────────────────────────
export const clientApi = {
  /** 定时上报 / 心跳（device_id 由后端从 JWT 读取） */
  reportLocation: (payload: ReportLocationPayload) =>
    http.post<ApiResponse<{ config?: Partial<DeviceConfig> }>>(
      '/api/v1/location/report',
      payload,
    ),

  /** SOS 紧急求救 */
  sendSOS: (payload: SOSPayload) =>
    http.post<ApiResponse>('/api/v1/location/sos', payload),

  /** 获取当前设备配置（device_id 由 JWT 决定） */
  getDeviceConfig: () =>
    http.get<ApiResponse<DeviceConfig>>('/api/v1/device/config'),
};
