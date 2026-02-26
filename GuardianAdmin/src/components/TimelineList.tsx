import React, { memo } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import dayjs from 'dayjs';
import type { LocationPoint } from '@appTypes/index';

interface TimelineItemProps {
  item: LocationPoint;
  index: number;
  total: number;
  onPress: (item: LocationPoint) => void;
}

const TimelineItem = memo(({ item, index, total, onPress }: TimelineItemProps) => {
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const dotColor = isFirst ? '#22c55e' : isLast ? '#ef4444' : '#3b82f6';

  return (
    <TouchableOpacity style={styles.item} onPress={() => onPress(item)} activeOpacity={0.7}>
      {/* 左侧时间轴线 */}
      <View style={styles.timelineCol}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        {!isLast && <View style={styles.line} />}
      </View>

      {/* 右侧内容 */}
      <View style={styles.content}>
        <Text style={styles.time}>
          {dayjs(item.timestamp).format('HH:mm:ss')}
        </Text>
        <Text style={styles.address} numberOfLines={2}>
          {item.address ?? `${item.lat.toFixed(5)}, ${item.lng.toFixed(5)}`}
        </Text>
        <Text style={styles.accuracy}>精度 ±{Math.round(item.accuracy)}m</Text>
      </View>
    </TouchableOpacity>
  );
});

TimelineItem.displayName = 'TimelineItem';

interface Props {
  points: LocationPoint[];
  onItemPress: (point: LocationPoint) => void;
}

export default function TimelineList({ points, onItemPress }: Props) {
  if (points.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>该日期暂无轨迹记录</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={points}
      keyExtractor={(_, i) => String(i)}
      renderItem={({ item, index }) => (
        <TimelineItem
          item={item}
          index={index}
          total={points.length}
          onPress={onItemPress}
        />
      )}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingVertical: 8, paddingHorizontal: 16 },
  item: { flexDirection: 'row', paddingVertical: 8 },
  timelineCol: { alignItems: 'center', width: 20, marginRight: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: '#334155',
    marginTop: 4,
    marginBottom: -4,
  },
  content: { flex: 1, paddingBottom: 8 },
  time: { color: '#94a3b8', fontSize: 12, marginBottom: 2 },
  address: { color: '#f1f5f9', fontSize: 14, lineHeight: 20 },
  accuracy: { color: '#64748b', fontSize: 11, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { color: '#64748b', fontSize: 15 },
});
