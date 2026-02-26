import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { storage, STORAGE_KEYS } from '@utils/constants';
import type {
  ApiResponse,
  DeviceConfig,
  ReportLocationPayload,
  SOSPayload,
} from '@appTypes/index';

// ─── 环境变量 ────────────────────────────────────────────────
// TODO: 将下面的 URL 替换为你自己的后端地址
// development: 本地调试地址（模拟器可用 http://localhost:3000，真机需用局域网 IP）
// staging / production: 替换为真实服务器域名
const BASE_URLS: Record<string, string> = {
  development: 'http://localhost:3000',
  staging: 'https://staging-api.guardian.app',
  production: 'https://api.guardian.app',
};

const ENV = (process.env.APP_ENV ?? 'development') as string;

// ─── Axios 实例 ──────────────────────────────────────────────
export const http = axios.create({
  baseURL: BASE_URLS[ENV] ?? BASE_URLS.development,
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
    // 具体 toast 展示由调用层处理，这里只做日志
    console.warn('[API Error]', error.message);
    return Promise.reject(error);
  },
);

// ─── 客户端 API ──────────────────────────────────────────────
export const clientApi = {
  /** 定时上报 / 心跳 */
  reportLocation: (payload: ReportLocationPayload) =>
    http.post<ApiResponse<{ config?: Partial<DeviceConfig> }>>(
      '/api/location/report',
      payload,
    ),

  /** SOS 紧急求救 */
  sendSOS: (payload: SOSPayload) =>
    http.post<ApiResponse>('/api/location/sos', payload),

  /** 获取当前设备配置 */
  getDeviceConfig: (deviceId: string) =>
    http.get<ApiResponse<DeviceConfig>>('/api/device/config', {
      params: { deviceId },
    }),
};
