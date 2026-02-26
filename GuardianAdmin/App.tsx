import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'react-native';

import RootNavigator from '@navigation/RootNavigator';
import {
  handleBackgroundMessage,
  getInitialNotification,
  subscribeToForegroundMessages,
  registerFCMToken,
  requestNotificationPermission,
} from '@services/fcmService';
import { useSOSStore } from '@stores/sosStore';
import type { SOSEvent } from '@appTypes/index';

// 后台消息处理（必须在组件外）
handleBackgroundMessage();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30_000 },
  },
});

function AppContent() {
  const { showSOS } = useSOSStore();

  useEffect(() => {
    const init = async () => {
      await requestNotificationPermission();
      await registerFCMToken();

      // TODO: 如需 iOS 前台通知样式，升级 @react-native-firebase/messaging 至支持
      // setForegroundNotificationPresentationOptions 的版本后在此处配置：
      // messaging().setForegroundNotificationPresentationOptions({ alert: true, badge: true, sound: true });

      const initialMsg = await getInitialNotification();
      if (initialMsg?.data?.type === 'sos_alert') {
        showSOS(initialMsg.data as unknown as SOSEvent);
      }
    };

    init().catch(console.error);

    const unsubscribe = subscribeToForegroundMessages({
      onSOS: showSOS,
      onConfigUpdated: () => {},
    });

    return unsubscribe;
  }, [showSOS]);

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
