# GuardianAdmin 初始化步骤

## TODO: 高德地图 API Key 配置

### iOS
编辑 `ios/GuardianAdmin/AppDelegate.mm`：
```objc
#import <AMapFoundationKit/AMapFoundationKit.h>
[AMapServices sharedServices].apiKey = @"YOUR_AMAP_API_KEY";
```

### Android
编辑 `android/app/src/main/AndroidManifest.xml`：
```xml
<meta-data android:name="com.amap.api.v2.apikey" android:value="YOUR_AMAP_API_KEY"/>
```

> TODO: 替换 `YOUR_AMAP_API_KEY` 为高德开放平台申请的 Key

## TODO: Firebase 配置

- iOS：将 `GoogleService-Info.plist` 放入 `ios/GuardianAdmin/` 目录
- Android：将 `google-services.json` 放入 `android/app/` 目录

## TODO: iOS 前台推送通知样式

当 @react-native-firebase/messaging 升级至支持 `setForegroundNotificationPresentationOptions` 的版本后，
在 `App.tsx` 中取消注释对应代码块。

## TODO: 环境变量配置

在项目根目录创建 `.env.development` / `.env.staging` / `.env.production`：
```
APP_ENV=development
API_BASE_URL=http://localhost:3000
WS_URL=ws://localhost:3000/ws/location
```
并安装 `react-native-dotenv` 或 `react-native-config`。

## TODO: 设备 ID 与 Auth Token 初始化

在 `src/utils/constants.ts` 的 `MMKV storage` 中，登录成功后写入：
```typescript
storage.set(STORAGE_KEYS.AUTH_TOKEN, 'your_jwt_token');
storage.set(STORAGE_KEYS.DEVICE_ID, 'target_device_id');
```
