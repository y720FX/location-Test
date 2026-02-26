import BackgroundGeolocation, {
  Location,
  State,
} from 'react-native-background-geolocation';
import { clientApi } from './api';
import { storage, STORAGE_KEYS } from '@utils/constants';
import type { DeviceConfig } from '@appTypes/index';

export type LocationCallback = (location: Location) => void;

// ─── 初始化后台定位 ──────────────────────────────────────────
export async function initBackgroundGeolocation(
  onLocation: LocationCallback,
): Promise<State> {
  BackgroundGeolocation.onLocation(onLocation, err => {
    console.warn('[LocationService] onLocation error:', err);
  });

  const state = await BackgroundGeolocation.ready({
    // TODO: react-native-background-geolocation 是商业库，需填入授权 License Key
    // 在 transistorsoft.com 购买授权后，将 key 填入下方：
    // license: 'YOUR_LICENSE_KEY',
    desiredAccuracy: BackgroundGeolocation.DESIRED_ACCURACY_HIGH,
    distanceFilter: 10,
    heartbeatInterval: 60,
    stopOnTerminate: false,
    startOnBoot: true,
    // iOS
    locationAuthorizationRequest: 'Always',
    locationAuthorizationAlert: {
      titleWhenNotEnabled: '需要「始终允许」定位权限',
      titleWhenOff: '请开启定位服务',
      instructions: '守护-用户版需要后台定位权限才能持续上报位置。',
      cancelButton: '取消',
      settingsButton: '去设置',
    },
    // Android
    backgroundPermissionRationale: {
      title: '需要后台定位权限',
      message: '请允许「始终允许」定位，以便 App 在后台持续上报您的位置。',
      positiveAction: '去设置',
      negativeAction: '取消',
    },
    notification: {
      title: '守护-用户版',
      text: '位置上报运行中',
    },
    debug: __DEV__,
    logLevel: __DEV__
      ? BackgroundGeolocation.LOG_LEVEL_VERBOSE
      : BackgroundGeolocation.LOG_LEVEL_ERROR,
  });

  return state;
}

// ─── 启动后台定位 ────────────────────────────────────────────
export function startTracking() {
  BackgroundGeolocation.start();
}

// ─── 停止后台定位 ────────────────────────────────────────────
export function stopTracking() {
  BackgroundGeolocation.stop();
}

// ─── 立即获取一次当前位置（用于 SOS） ───────────────────────
export function getCurrentLocation(): Promise<Location> {
  return BackgroundGeolocation.getCurrentPosition({
    timeout: 10,
    maximumAge: 5000,
    desiredAccuracy: 10,
    samples: 1,
  });
}

// ─── 上报一次位置到服务器 ────────────────────────────────────
export async function reportLocation(location: Location): Promise<void> {
  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';
  const res = await clientApi.reportLocation({
    lat: location.coords.latitude,
    lng: location.coords.longitude,
    accuracy: location.coords.accuracy,
    deviceId,
    timestamp: location.timestamp
      ? new Date(location.timestamp).getTime()
      : Date.now(),
  });

  // 解析响应中的最新配置
  const config = res.data?.config;
  if (config) {
    const existing = storage.getString(STORAGE_KEYS.DEVICE_CONFIG);
    const parsed: Partial<DeviceConfig> = existing ? JSON.parse(existing) : {};
    const merged = { ...parsed, ...config };
    storage.set(STORAGE_KEYS.DEVICE_CONFIG, JSON.stringify(merged));
  }
}
