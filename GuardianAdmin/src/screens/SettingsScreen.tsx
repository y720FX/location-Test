import React, { useCallback } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { storage, STORAGE_KEYS } from '@utils/constants';

interface SettingRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  destructive?: boolean;
}

function SettingRow({ label, value, onPress, rightElement, destructive }: SettingRowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <Text style={[styles.rowLabel, destructive && styles.destructive]}>{label}</Text>
      {rightElement ?? (
        <Text style={styles.rowValue}>{value}</Text>
      )}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '未绑定';

  const handleLogout = useCallback(() => {
    Alert.alert('退出登录', '确认退出当前账号？', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: () => {
          storage.delete(STORAGE_KEYS.AUTH_TOKEN);
          // 实际项目中重置导航到登录页
        },
      },
    ]);
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>设置</Text>

        {/* 账号信息 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>账号信息</Text>
          <SettingRow label="设备 ID" value={deviceId} />
        </View>

        {/* 通知设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>通知</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>SOS 弹窗提醒</Text>
            <Switch
              value={true}
              trackColor={{ false: '#334155', true: '#3b82f6' }}
              thumbColor="#fff"
              onValueChange={() => {}}
            />
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>位置长时间未更新提醒</Text>
            <Switch
              value={true}
              trackColor={{ false: '#334155', true: '#3b82f6' }}
              thumbColor="#fff"
              onValueChange={() => {}}
            />
          </View>
        </View>

        {/* 关于 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>关于</Text>
          <SettingRow label="版本" value="v1.0.0" />
          <SettingRow label="技术支持" value="guardian@example.com" />
        </View>

        {/* 退出 */}
        <View style={styles.section}>
          <SettingRow
            label="退出登录"
            destructive
            onPress={handleLogout}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 20 },
  pageTitle: {
    color: '#f1f5f9',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 16,
  },
  section: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    marginBottom: 16,
    overflow: 'hidden',
  },
  sectionTitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#0f172a',
  },
  rowLabel: { color: '#f1f5f9', fontSize: 15 },
  rowValue: { color: '#64748b', fontSize: 14 },
  destructive: { color: '#ef4444' },
});
