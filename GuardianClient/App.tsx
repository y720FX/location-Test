import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'react-native';

import HomeScreen from '@screens/HomeScreen';
import { handleBackgroundMessage } from '@services/fcmService';

// 注册后台消息处理（必须在组件外调用）
handleBackgroundMessage();

// TODO: 如需 iOS 前台通知样式，升级 @react-native-firebase/messaging 至支持
// setForegroundNotificationPresentationOptions 的版本后在 App 初始化时配置。

const Stack = createStackNavigator();
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30_000 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home" component={HomeScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );
}
