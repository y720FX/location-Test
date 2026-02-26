import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';
import dayjs from 'dayjs';
import { useConfigStore, getModeLabel } from '@stores/configStore';
import { useLocationStore } from '@stores/locationStore';
import { NO_UPDATE_TIMEOUT_MS } from '@utils/constants';

export default function ReportStatusBar() {
  const { config } = useConfigStore();
  const { lastReportedAt } = useLocationStore();
  const [now, setNow] = useState(Date.now());
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // 每秒刷新以更新"最后上报时间"文案
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // 上报中：绿色脉冲动画
  useEffect(() => {
    if (config.mode !== 'auto') return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [config.mode, pulseAnim]);

  const isStale =
    config.mode === 'auto' &&
    lastReportedAt !== null &&
    now - lastReportedAt > NO_UPDATE_TIMEOUT_MS;

  const dotColor =
    config.mode === 'auto' ? '#22c55e' :
    config.mode === 'manual' ? '#3b82f6' :
    '#9ca3af';

  const modeLabel = getModeLabel(config.mode, config.interval);

  const lastReportText = lastReportedAt
    ? `最后上报：${dayjs(lastReportedAt).format('HH:mm:ss')}`
    : '尚未上报';

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Animated.View
          style={[styles.dot, { backgroundColor: dotColor, opacity: pulseAnim }]}
        />
        <View>
          <Text style={[styles.modeText, config.mode === 'paused' && styles.pausedText]}>
            {modeLabel}
          </Text>
          {isStale && (
            <Text style={styles.staleWarning}>
              长时间未更新，请检查客户端
            </Text>
          )}
        </View>
      </View>
      <Text style={styles.timeText}>{lastReportText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  modeText: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '500',
  },
  pausedText: {
    color: '#9ca3af',
  },
  staleWarning: {
    color: '#f97316',
    fontSize: 12,
    marginTop: 2,
  },
  timeText: {
    color: '#94a3b8',
    fontSize: 12,
  },
});
