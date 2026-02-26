import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLocationStore } from '@stores/locationStore';

const SIGNAL_CONFIG = {
  good:  { label: '强', color: '#22c55e', bars: 3 },
  fair:  { label: '中', color: '#f59e0b', bars: 2 },
  poor:  { label: '弱', color: '#ef4444', bars: 1 },
} as const;

function SignalBars({ level }: { level: keyof typeof SIGNAL_CONFIG }) {
  const { bars, color } = SIGNAL_CONFIG[level];
  return (
    <View style={signalStyles.container}>
      {[1, 2, 3].map(b => (
        <View
          key={b}
          style={[
            signalStyles.bar,
            { height: 4 + b * 4, backgroundColor: b <= bars ? color : '#334155' },
          ]}
        />
      ))}
    </View>
  );
}

const signalStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 5, borderRadius: 2 },
});

export default function LocationCard() {
  const { current, signalLevel } = useLocationStore();

  if (!current) {
    return (
      <View style={styles.container}>
        <Text style={styles.placeholder}>正在获取位置信息…</Text>
      </View>
    );
  }

  const isLowAccuracy = current.accuracy > 100;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.address} numberOfLines={2}>
          {current.address ?? `${current.lat.toFixed(6)}, ${current.lng.toFixed(6)}`}
        </Text>
      </View>
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>精度</Text>
          <Text style={[styles.metaValue, isLowAccuracy && styles.lowAccuracy]}>
            ±{Math.round(current.accuracy)}m
            {isLowAccuracy ? ' ⚠' : ''}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>GPS 信号</Text>
          <View style={styles.signalRow}>
            <SignalBars level={signalLevel} />
            <Text style={[styles.metaValue, { color: SIGNAL_CONFIG[signalLevel].color }]}>
              {SIGNAL_CONFIG[signalLevel].label}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
  },
  placeholder: {
    color: '#94a3b8',
    fontSize: 14,
    textAlign: 'center',
  },
  row: {
    marginBottom: 12,
  },
  address: {
    color: '#f1f5f9',
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 24,
  },
  metaItem: {
    gap: 4,
  },
  metaLabel: {
    color: '#64748b',
    fontSize: 12,
  },
  metaValue: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '500',
  },
  lowAccuracy: {
    color: '#f97316',
  },
  signalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
