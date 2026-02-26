# GuardianClient — 配置清单

> 以下每一项都对应代码中的 `TODO:` 注释，按顺序配置后即可运行。

---

## 1. TODO: 安装依赖

```bash
cd GuardianClient
npm install
```

---

## 2. TODO: 高德地图 API Key

在 [高德开放平台](https://lbs.amap.com/) 创建应用，获取 iOS/Android 两个 Key。

### iOS
编辑 `ios/GuardianClient/AppDelegate.mm`：
```objc
#import <AMapFoundationKit/AMapFoundationKit.h>

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {
  [AMapServices sharedServices].apiKey = @"YOUR_IOS_AMAP_API_KEY"; // ← 替换这里
  // ...
}
```

### Android
编辑 `android/app/src/main/AndroidManifest.xml`，在 `<application>` 标签内：
```xml
<meta-data
  android:name="com.amap.api.v2.apikey"
  android:value="YOUR_ANDROID_AMAP_API_KEY" />  <!-- ← 替换这里 -->
```

---

## 3. TODO: Firebase 配置文件

在 [Firebase Console](https://console.firebase.google.com/) 创建项目并下载配置文件：

| 平台 | 文件名 | 放置路径 |
|------|--------|---------|
| iOS | `GoogleService-Info.plist` | `ios/GuardianClient/GoogleService-Info.plist` |
| Android | `google-services.json` | `android/app/google-services.json` |

---

## 4. TODO: react-native-background-geolocation 授权 Key

该库为商业授权库（[transistorsoft.com](https://www.transistorsoft.com/)），购买后在 `src/services/locationService.ts` 中填入：

```typescript
// 找到 BackgroundGeolocation.ready({ ... }) 调用，取消注释并填入：
license: 'YOUR_LICENSE_KEY',
```

---

## 5. TODO: iOS Info.plist 后台定位权限

编辑 `ios/GuardianClient/Info.plist`，添加以下字段：
```xml
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>守护-用户版需要始终允许定位权限，以便在后台持续上报您的位置。</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>守护-用户版需要定位权限以显示您的当前位置。</string>

<key>UIBackgroundModes</key>
<array>
  <string>location</string>
  <string>fetch</string>
  <string>remote-notification</string>
</array>
```

---

## 6. TODO: Android 后台定位权限

编辑 `android/app/src/main/AndroidManifest.xml`，添加：
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<!-- Android 10+ 必须 -->
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
```

---

## 7. TODO: 服务器 URL 配置

编辑 `src/services/api.ts`，将 BASE_URLS 替换为你的后端地址：
```typescript
const BASE_URLS = {
  development: 'http://192.168.1.100:3000',  // 真机调试用局域网 IP
  staging:     'https://你的测试域名.com',
  production:  'https://你的生产域名.com',
};
```

切换环境通过 `process.env.APP_ENV` 控制（安装 `react-native-config` 后在 `.env` 文件配置）。

---

## 8. TODO: DeviceID 和 AuthToken 初始化

在登录成功后写入（可在登录页完成，也可由服务器在首次注册时下发）：
```typescript
import { storage, STORAGE_KEYS } from '@utils/constants';

// 登录成功回调中：
storage.set(STORAGE_KEYS.DEVICE_ID, response.deviceId);
storage.set(STORAGE_KEYS.AUTH_TOKEN, response.token);
```

---

## 9. TODO: FCM Token 上报

编辑 `src/services/fcmService.ts` 中的 `registerFCMToken()`，将 Token 上报到后端：
```typescript
// 示例：取消注释并实现
await clientApi.bindFCMToken({ deviceId, token });
```
后端凭此 Token 才能向该设备推送 `config_updated` 消息。

---

## 10. TODO: iOS 前台推送通知样式

当 `@react-native-firebase/messaging` 升级至支持 `setForegroundNotificationPresentationOptions` 的版本后，
在 `App.tsx` 中取消注释对应代码块。

---

## 配置优先级

| 优先级 | 项目 | 不配置的影响 |
|--------|------|-------------|
| 🔴 必须 | 高德地图 API Key | 地图无法显示 |
| 🔴 必须 | Firebase 配置文件 | App 无法启动（Firebase 初始化失败） |
| 🔴 必须 | iOS Info.plist 权限 | iOS 无法后台定位 |
| 🔴 必须 | Android 权限声明 | Android 无法后台定位 |
| 🟡 重要 | background-geolocation Key | 定位功能受限（开发模式可能有 watermark） |
| 🟡 重要 | 服务器 URL | 无法上报位置和发送 SOS |
| 🟡 重要 | DeviceID & AuthToken | 所有 API 请求会失败 |
| 🟢 可选 | FCM Token 上报 | 无法接收远程配置更新推送 |
