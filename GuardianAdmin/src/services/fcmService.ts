import messaging, {
  FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import type { SOSEvent } from '@appTypes/index';

export async function requestNotificationPermission(): Promise<boolean> {
  const status = await messaging().requestPermission();
  return (
    status === messaging.AuthorizationStatus.AUTHORIZED ||
    status === messaging.AuthorizationStatus.PROVISIONAL
  );
}

export async function registerFCMToken(): Promise<void> {
  await messaging().registerDeviceForRemoteMessages();
  const token = await messaging().getToken();
  console.log('[AdminFCM] Token:', token);
}

/** 监听前台 FCM 消息（SOS / 配置更新） */
export function subscribeToForegroundMessages(handlers: {
  onSOS: (event: SOSEvent) => void;
  onConfigUpdated: () => void;
}): () => void {
  return messaging().onMessage(
    async (msg: FirebaseMessagingTypes.RemoteMessage) => {
      const type = msg.data?.type as string | undefined;
      if (type === 'sos_alert') {
        handlers.onSOS(msg.data as unknown as SOSEvent);
      } else if (type === 'config_updated') {
        handlers.onConfigUpdated();
      }
    },
  );
}

/** 后台消息处理（App 在后台/被杀死时，点击通知唤起 App） */
export function handleBackgroundMessage(): void {
  messaging().setBackgroundMessageHandler(async msg => {
    console.log('[AdminFCM] Background message:', msg);
  });
}

/** 获取 App 从通知唤起时携带的初始消息 */
export async function getInitialNotification(): Promise<FirebaseMessagingTypes.RemoteMessage | null> {
  return messaging().getInitialNotification();
}
