import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MapView, Marker, Polyline } from 'react-native-amap3d';
import type { CameraPosition } from 'react-native-amap3d';
import dayjs from 'dayjs';

import TimelineList from '@components/TimelineList';
import { adminApi } from '@services/api';
import { storage, STORAGE_KEYS } from '@utils/constants';
import type { LocationPoint } from '@appTypes/index';

const PANEL_HEIGHT = 280;

export default function HistoryScreen() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [points, setPoints] = useState<LocationPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const mapRef = useRef<InstanceType<typeof MapView>>(null);
  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';

  const moveCamera = useCallback((lat: number, lng: number) => {
    const pos: CameraPosition = {
      target: { latitude: lat, longitude: lng },
      zoom: 16,
    };
    mapRef.current?.moveCamera(pos, 600);
  }, []);

  const fetchHistory = useCallback(
    async (date: Date) => {
      setIsLoading(true);
      setPoints([]);
      try {
        const dateStr = dayjs(date).format('YYYY-MM-DD');
        const res = await adminApi.getHistory(deviceId, dateStr);
        const fetched = res.data.data.points ?? [];
        setPoints(fetched);
        if (fetched.length > 0) {
          moveCamera(fetched[0].lat, fetched[0].lng);
        }
      } catch {
        setPoints([]);
      } finally {
        setIsLoading(false);
      }
    },
    [deviceId, moveCamera],
  );

  const handleDateChange = useCallback(
    (_: unknown, date?: Date) => {
      setShowDatePicker(Platform.OS === 'ios');
      if (date) {
        setSelectedDate(date);
        fetchHistory(date);
      }
    },
    [fetchHistory],
  );

  const handlePointPress = useCallback((point: LocationPoint) => {
    moveCamera(point.lat, point.lng);
  }, [moveCamera]);

  // Polyline 需要 LatLng[]（latitude/longitude）
  const polylinePoints = points.map(p => ({
    latitude: p.lat,
    longitude: p.lng,
  }));

  return (
    <SafeAreaView style={styles.safe}>
      {/* 顶部日期选择器 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>历史足迹</Text>
        <TouchableOpacity
          style={styles.dateBtn}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateBtnText}>
            {dayjs(selectedDate).format('YYYY-MM-DD')}
          </Text>
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          maximumDate={new Date()}
          onChange={handleDateChange}
          themeVariant="dark"
        />
      )}

      {/* 地图区域 */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          // TODO: 高德地图需在原生层配置 API Key，详见 SETUP.md
          initialCameraPosition={{
            target: { latitude: 39.9042, longitude: 116.4074 },
            zoom: 12,
          }}
        >
          {/* 轨迹折线 */}
          {polylinePoints.length > 1 && (
            <Polyline
              points={polylinePoints}
              width={4}
              color="#3b82f6"
            />
          )}

          {/* 起点（绿色） */}
          {points.length > 0 && (
            <Marker
              position={{ latitude: points[0].lat, longitude: points[0].lng }}
            >
              <View style={[styles.markerDot, { backgroundColor: '#22c55e' }]} />
            </Marker>
          )}

          {/* 终点（红色） */}
          {points.length > 1 && (
            <Marker
              position={{
                latitude: points[points.length - 1].lat,
                longitude: points[points.length - 1].lng,
              }}
            >
              <View style={[styles.markerDot, { backgroundColor: '#ef4444' }]} />
            </Marker>
          )}
        </MapView>

        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.loadingText}>加载轨迹中…</Text>
          </View>
        )}
      </View>

      {/* 时间轴列表 */}
      <View style={[styles.panel, { height: PANEL_HEIGHT }]}>
        <View style={styles.panelHandle} />
        {isLoading ? (
          <View style={styles.panelLoading}>
            <ActivityIndicator color="#3b82f6" />
          </View>
        ) : (
          <TimelineList points={points} onItemPress={handlePointPress} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1e293b',
  },
  headerTitle: { color: '#f1f5f9', fontSize: 17, fontWeight: '700' },
  dateBtn: {
    backgroundColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dateBtnText: { color: '#3b82f6', fontSize: 14, fontWeight: '600' },
  mapContainer: { flex: 1, position: 'relative', minHeight: 300 },
  markerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    borderColor: '#fff',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: { color: '#94a3b8', fontSize: 14 },
  panel: {
    backgroundColor: '#1e293b',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  panelHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#334155',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  panelLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
