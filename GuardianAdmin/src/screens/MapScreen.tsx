import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Linking,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MapView, Marker } from 'react-native-amap3d';
import type { CameraPosition } from 'react-native-amap3d';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import DeviceInfoOverlay from '@components/DeviceInfoOverlay';
import SOSAlertModal from '@components/SOSAlertModal';

import { useDeviceStore } from '@stores/deviceStore';
import { useSOSStore } from '@stores/sosStore';

import { wsService } from '@services/wsService';
import { adminApi } from '@services/api';
import { storage, STORAGE_KEYS, POLLING_INTERVAL_MS } from '@utils/constants';
import type { LocationPoint, SOSEvent } from '@appTypes/index';

export default function MapScreen() {
  const { status, wsConnected, setStatus, updateLocation, setWsConnected } =
    useDeviceStore();
  const { showSOS } = useSOSStore();

  const mapRef = useRef<InstanceType<typeof MapView>>(null);
  const [mapType, setMapType] = useState<0 | 2>(0); // 0=标准, 2=卫星
  const [sosMarker, setSOSMarker] = useState<LocationPoint | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';

  // ─── 移动地图相机 ─────────────────────────────────────────
  const moveCamera = useCallback((lat: number, lng: number, zoom = 15) => {
    const pos: CameraPosition = {
      target: { latitude: lat, longitude: lng },
      zoom,
    };
    mapRef.current?.moveCamera(pos, 800);
  }, []);

  // ─── 获取最新位置（轮询用） ─────────────────────────────────
  const fetchLatest = useCallback(async () => {
    try {
      const res = await adminApi.getLatestLocation(deviceId);
      setStatus(res.data.data);
    } catch {
      // 静默失败
    }
  }, [deviceId, setStatus]);

  // ─── 启动 WebSocket，失败降级为轮询 ────────────────────────
  const startRealtime = useCallback(() => {
    wsService.connect(deviceId, {
      onLocation: (point: LocationPoint) => {
        updateLocation(point);
        moveCamera(point.lat, point.lng);
      },
      onSOS: (event: SOSEvent) => showSOS(event),
      onStatus: (connected: boolean) => {
        setWsConnected(connected);
        if (!connected) {
          if (!pollingRef.current) {
            pollingRef.current = setInterval(fetchLatest, POLLING_INTERVAL_MS);
          }
        } else {
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }
        }
      },
    });
  }, [deviceId, fetchLatest, updateLocation, moveCamera, showSOS, setWsConnected]);

  // ─── 页面聚焦时连接，离焦时断开 ────────────────────────────
  useFocusEffect(
    useCallback(() => {
      fetchLatest();
      startRealtime();
      return () => {
        wsService.disconnect();
        if (pollingRef.current) clearInterval(pollingRef.current);
        pollingRef.current = null;
      };
    }, [fetchLatest, startRealtime]),
  );

  // ─── 有新位置时移动相机 ────────────────────────────────────
  useEffect(() => {
    if (status?.location) {
      moveCamera(status.location.lat, status.location.lng);
    }
  }, [status?.location, moveCamera]);

  // ─── SOS 弹窗 → 在地图上标记 ──────────────────────────────
  const handleSOSViewOnMap = useCallback((lat: number, lng: number) => {
    setSOSMarker({ lat, lng, accuracy: 0, timestamp: Date.now() });
    moveCamera(lat, lng, 16);
  }, [moveCamera]);

  // ─── 导航到被定位者 ─────────────────────────────────────────
  const handleNavigate = useCallback(async () => {
    if (!status?.location) return;
    const { lat, lng } = status.location;
    const amapScheme = `amap://navi?sourceApplication=guardian&lat=${lat}&lon=${lng}`;
    const webUrl = `https://uri.amap.com/navigation?to=${lng},${lat}`;
    const canOpen = await Linking.canOpenURL(amapScheme);
    Linking.openURL(canOpen ? amapScheme : webUrl);
  }, [status]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={StyleSheet.absoluteFillObject}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          mapType={mapType}
          // TODO: 高德地图初始化需要在原生层配置 API Key，详见 SETUP.md
          initialCameraPosition={{
            target: { latitude: 39.9042, longitude: 116.4074 },
            zoom: 12,
          }}
        >
          {/* 被定位者 Marker */}
          {status && (
            <Marker
              position={{
                latitude: status.location.lat,
                longitude: status.location.lng,
              }}
            >
              <View style={styles.markerContainer}>
                <View style={[
                  styles.markerDot,
                  status.location.accuracy > 100 && styles.markerLowAccuracy,
                ]} />
                {status.location.accuracy > 100 && (
                  <View style={styles.lowAccuracyBadge}>
                    <Text style={styles.lowAccuracyText}>精度低</Text>
                  </View>
                )}
              </View>
            </Marker>
          )}

          {/* SOS 位置标记（红色） */}
          {sosMarker && (
            <Marker
              position={{ latitude: sosMarker.lat, longitude: sosMarker.lng }}
            >
              <View style={styles.sosMarker}>
                <Text style={styles.sosMarkerText}>🆘</Text>
              </View>
            </Marker>
          )}
        </MapView>

        {/* 设备信息浮层 */}
        {status && <DeviceInfoOverlay status={status} />}

        {/* 地图类型切换 */}
        <TouchableOpacity
          style={styles.mapTypeBtn}
          onPress={() => setMapType(t => (t === 0 ? 2 : 0))}
        >
          <Text style={styles.mapTypeBtnText}>
            {mapType === 0 ? '卫星图' : '标准图'}
          </Text>
        </TouchableOpacity>

        {/* 顶部刷新 */}
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchLatest}>
          <Text style={styles.refreshBtnText}>刷新</Text>
        </TouchableOpacity>

        {/* WS 离线横幅 */}
        {!wsConnected && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>
              WebSocket 已断开，轮询中（每 30s）
            </Text>
          </View>
        )}
      </View>

      {/* 底部导航按钮 */}
      {status && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.navBtn} onPress={handleNavigate}>
            <Text style={styles.navBtnText}>导航到此处</Text>
          </TouchableOpacity>
        </View>
      )}

      <SOSAlertModal onViewOnMap={handleSOSViewOnMap} />
      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  markerContainer: { alignItems: 'center' },
  markerDot: {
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
  markerLowAccuracy: { backgroundColor: '#f97316' },
  lowAccuracyBadge: {
    backgroundColor: '#f97316',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginTop: 2,
  },
  lowAccuracyText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  sosMarker: {
    backgroundColor: '#dc2626',
    borderRadius: 20,
    padding: 4,
    shadowColor: '#dc2626',
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  sosMarkerText: { fontSize: 20 },
  mapTypeBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 16,
    left: 16,
    backgroundColor: 'rgba(15,23,42,0.88)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  mapTypeBtnText: { color: '#f1f5f9', fontSize: 13, fontWeight: '600' },
  refreshBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 16,
    right: 16,
    backgroundColor: 'rgba(15,23,42,0.88)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  refreshBtnText: { color: '#3b82f6', fontSize: 13, fontWeight: '600' },
  offlineBanner: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 108 : 64,
    left: 16,
    right: 16,
    backgroundColor: '#f97316',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  offlineBannerText: { color: '#fff', fontSize: 12, textAlign: 'center' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    backgroundColor: 'rgba(15,23,42,0.9)',
  },
  navBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  navBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
