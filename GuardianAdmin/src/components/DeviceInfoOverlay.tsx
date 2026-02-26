import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';
import type { DeviceStatus } from '@appTypes/index';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

const MODE_LABEL: Record<string, string> = {
  auto: '自动上报',
  manual: '手动查询',
  paused: '已暂停',
};

interface Props {
  status: DeviceStatus;
}

export default function DeviceInfoOverlay({ status }: Props) {
  const { deviceName, location, mode } = status;
  const isLowAccuracy = location.accuracy > 100;

  return (
    <View style={styles.container}>
      <Text style={styles.name}>{deviceName}</Text>
      <View style={styles.row}>
        <Text style={styles.label}>更新</Text>
        <Text style={styles.value}>
          {dayjs(location.timestamp).fromNow()}
        </Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>模式</Text>
        <Text style={styles.value}>{MODE_LABEL[mode] ?? mode}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>精度</Text>
        <Text style={[styles.value, isLowAccuracy && styles.lowAccuracy]}>
          ±{Math.round(location.accuracy)}m{isLowAccuracy ? ' ⚠' : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(15,23,42,0.88)',
    borderRadius: 12,
    padding: 12,
    minWidth: 140,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  name: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  label: { color: '#64748b', fontSize: 12 },
  value: { color: '#94a3b8', fontSize: 12, fontWeight: '500' },
  lowAccuracy: { color: '#f97316' },
});
