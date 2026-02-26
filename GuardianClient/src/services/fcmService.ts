import messaging, {
  FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { clientApi } from './api';
import { storage, STORAGE_KEYS } from '@utils/constants';
import type { FCMPayload } from '@appTypes/index';

// ─── 请求通知权限（iOS） ──────────────────────────────────────
export async function requestNotificationPermission(): Promise<boolean> {
  const authStatus = await messaging().requestPermission();
  return (
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL
  );
}

// ─── 注册 FCM Token ──────────────────────────────────────────
export async function registerFCMToken(): Promise<void> {
  await messaging().registerDeviceForRemoteMessages();
  const token = await messaging().getToken();
  console.log('[FCM] Token:', token);
  // TODO: 将 FCM Token 上报至后端，与 deviceId 绑定，后端才能推送消息给该设备
  // 示例：await clientApi.bindFCMToken({ deviceId, token });
}

// ─── 监听前台消息（config_updated） ──────────────────────────
export function subscribeToForegroundMessages(
  onConfigUpdated: () => void,
): () => void {
  return messaging().onMessage(
    async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
      const payload = remoteMessage.data as unknown as FCMPayload | undefined;
      if (!payload) return;

      if (payload.type === 'config_updated') {
        const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';
        try {
          const res = await clientApi.getDeviceConfig(deviceId);
          const config = res.data.data;
          storage.set(STORAGE_KEYS.DEVICE_CONFIG, JSON.stringify(config));
          onConfigUpdated();
        } catch (e) {
          console.warn('[FCM] 拉取配置失败', e);
        }
      }
    },
  );
}

// ─── 监听后台/被杀死时消息（App 启动时调用） ────────────────
export function handleBackgroundMessage(): void {
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    console.log('[FCM] Background message:', remoteMessage);
  });
}
