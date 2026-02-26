import React, { useCallback, useEffect, useRef } from 'react';
import {
  Dimensions,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MapView, Marker } from 'react-native-amap3d';
import type { CameraPosition } from 'react-native-amap3d';
import type { Location } from 'react-native-background-geolocation';
import Toast from 'react-native-toast-message';

import ReportStatusBar from '@components/ReportStatusBar';
import LocationCard from '@components/LocationCard';
import SOSButton from '@components/SOSButton';

import { useConfigStore } from '@stores/configStore';
import { useLocationStore } from '@stores/locationStore';

import {
  initBackgroundGeolocation,
  startTracking,
  stopTracking,
  reportLocation,
} from '@services/locationService';
import {
  subscribeToForegroundMessages,
  registerFCMToken,
} from '@services/fcmService';
import { clientApi } from '@services/api';
import { storage, STORAGE_KEYS } from '@utils/constants';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAP_HEIGHT = SCREEN_HEIGHT * 0.55;

export default function HomeScreen() {
  const { config, setConfig, loadFromStorage } = useConfigStore();
  const { current, setLocation, setTracking, markReported } = useLocationStore();

  const mapRef = useRef<InstanceType<typeof MapView>>(null);
  const reportTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── 移动地图相机跟随当前位置 ────────────────────────────
  const moveCamera = useCallback((lat: number, lng: number) => {
    const pos: CameraPosition = {
      target: { latitude: lat, longitude: lng },
      zoom: 16,
    };
    mapRef.current?.moveCamera(pos, 600);
  }, []);

  // ─── 处理位置更新 ─────────────────────────────────────────
  const handleLocation = useCallback(
    async (loc: Location) => {
      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;

      setLocation({
        lat,
        lng,
        accuracy: loc.coords.accuracy,
        timestamp: loc.timestamp
          ? new Date(loc.timestamp).getTime()
          : Date.now(),
      });

      // 地图跟随位置（不可手动拖拽效果）
      moveCamera(lat, lng);

      if (config.mode === 'auto') {
        try {
          await reportLocation(loc);
          markReported();
        } catch {
          // 全局 error handler 已处理
        }
      }
    },
    [config.mode, setLocation, markReported, moveCamera],
  );

  // ─── 拉取服务器配置 ────────────────────────────────────────
  const fetchConfig = useCallback(async () => {
    const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';
    try {
      const res = await clientApi.getDeviceConfig(deviceId);
      setConfig(res.data.data);
    } catch {
      // 静默失败，使用本地缓存
    }
  }, [setConfig]);

  // ─── 初始化 ───────────────────────────────────────────────
  useEffect(() => {
    loadFromStorage();

    const init = async () => {
      // TODO: react-native-background-geolocation 需要商业授权 Key，详见 SETUP.md
      await initBackgroundGeolocation(handleLocation);
      setTracking(true);
      startTracking();
      await fetchConfig();
      // TODO: Firebase 需配置 GoogleService-Info.plist（iOS）和 google-services.json（Android）
      await registerFCMToken();
    };

    init().catch(console.error);

    const unsubscribeFCM = subscribeToForegroundMessages(fetchConfig);

    return () => {
      unsubscribeFCM();
      stopTracking();
      setTracking(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 根据模式控制上报定时器 ────────────────────────────────
  useEffect(() => {
    if (reportTimerRef.current) clearInterval(reportTimerRef.current);

    if (config.mode === 'auto') {
      // background-geolocation 自行触发定位，定时器仅作保底
      reportTimerRef.current = setInterval(() => {}, config.interval * 60 * 1000);
    }

    return () => {
      if (reportTimerRef.current) clearInterval(reportTimerRef.current);
    };
  }, [config.mode, config.interval]);

  return (
    <SafeAreaView style={styles.safe}>
      {/* 顶部状态栏 */}
      <ReportStatusBar />

      {/* 地图区域（占屏幕 55%，跟随位置，不可拖拽） */}
      <View style={[styles.mapContainer, { height: MAP_HEIGHT }]}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          scrollGesturesEnabled={false}
          zoomGesturesEnabled={false}
          rotateGesturesEnabled={false}
          tiltGesturesEnabled={false}
          // TODO: 高德地图需在原生层配置 API Key，详见 SETUP.md
          initialCameraPosition={{
            target: { latitude: 39.9042, longitude: 116.4074 },
            zoom: 16,
          }}
        >
          {current && (
            <Marker
              position={{ latitude: current.lat, longitude: current.lng }}
            >
              <View style={styles.currentLocationDot} />
            </Marker>
          )}
        </MapView>

        {/* 精度低时的橙色角标 */}
        {current && current.accuracy > 100 && (
          <View style={styles.lowAccuracyBadge}>
            <Text style={styles.lowAccuracyText}>精度低</Text>
          </View>
        )}
      </View>

      {/* 底部信息区域 */}
      <ScrollView
        style={styles.infoArea}
        contentContainerStyle={styles.infoContent}
        scrollEnabled={false}
      >
        <LocationCard />
        <SOSButton />
      </ScrollView>

      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  mapContainer: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  currentLocationDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#3b82f6',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 6,
  },
  infoArea: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  infoContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  lowAccuracyBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#f97316',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lowAccuracyText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
