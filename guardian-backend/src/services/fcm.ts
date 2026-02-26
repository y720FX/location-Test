import admin from 'firebase-admin';

let initialized = false;

function getApp(): admin.app.App {
  if (!initialized) {
    const serviceAccountB64 = process.env.FCM_SERVICE_ACCOUNT;
    if (!serviceAccountB64) {
      throw new Error('FCM_SERVICE_ACCOUNT environment variable is not set');
    }
    const serviceAccount = JSON.parse(
      Buffer.from(serviceAccountB64, 'base64').toString('utf-8'),
    ) as admin.ServiceAccount;

    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    initialized = true;
  }
  return admin.app();
}

export interface FcmMessage {
  token: string;
  data: Record<string, string>;
  priority?: 'high' | 'normal';
}

export async function sendFcmMessage({ token, data, priority = 'normal' }: FcmMessage) {
  if (process.env.NODE_ENV === 'test') return { messageId: 'test-message-id' };

  const messaging = getApp().messaging();
  return messaging.send({
    token,
    data,
    android: { priority: priority === 'high' ? 'high' : 'normal' },
    apns: {
      headers: { 'apns-priority': priority === 'high' ? '10' : '5' },
    },
  });
}

/** 发送 SOS 高优先级推送给管理端 */
export async function sendSosAlert(params: {
  managerToken: string;
  sosId: string;
  deviceId: string;
  lat: number;
  lng: number;
  address?: string | null;
  time: string;
}) {
  return sendFcmMessage({
    token: params.managerToken,
    priority: 'high',
    data: {
      type: 'sos',
      sos_id: params.sosId,
      device_id: params.deviceId,
      lat: String(params.lat),
      lng: String(params.lng),
      address: params.address ?? '',
      time: params.time,
    },
  });
}

/** 通知客户端配置已更新 */
export async function sendConfigUpdate(clientToken: string, deviceId: string) {
  return sendFcmMessage({
    token: clientToken,
    data: { type: 'config_updated', device_id: deviceId },
  });
}

/** 通知客户端立即采集并上报位置 */
export async function sendPullRequest(clientToken: string, requestId: string) {
  return sendFcmMessage({
    token: clientToken,
    priority: 'high',
    data: { type: 'pull_request', request_id: requestId },
  });
}
