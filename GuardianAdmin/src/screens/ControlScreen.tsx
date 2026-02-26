import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';

import { useDeviceStore } from '@stores/deviceStore';
import { adminApi } from '@services/api';
import { storage, STORAGE_KEYS, MANUAL_PULL_TIMEOUT_MS } from '@utils/constants';
import type { ReportMode } from '@appTypes/index';

type ModeOption = { value: ReportMode; label: string; desc: string };

const MODE_OPTIONS: ModeOption[] = [
  {
    value: 'auto',
    label: '自动上报',
    desc: '客户端每隔 N 分钟自动上报位置',
  },
  {
    value: 'manual',
    label: '手动查询',
    desc: '关闭自动上报，由管理端主动拉取',
  },
];

export default function ControlScreen() {
  const navigation = useNavigation();
  const { config, setConfig } = useDeviceStore();

  const [mode, setMode] = useState<ReportMode>(config?.mode ?? 'auto');
  const [interval, setInterval] = useState(config?.interval ?? 5);
  const [isSaving, setIsSaving] = useState(false);
  const [isPulling, setIsPulling] = useState(false);

  const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';

  // 同步 store → local state
  useEffect(() => {
    if (config) {
      setMode(config.mode);
      setInterval(config.interval);
    }
  }, [config]);

  // ─── 保存并推送配置 ─────────────────────────────────────
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await adminApi.updateDeviceConfig({ device_id: deviceId, mode, interval });
      setConfig(res.data.data);
      Toast.show({
        type: 'success',
        text1: '配置已推送，客户端将在下次心跳时生效',
        position: 'bottom',
      });
    } catch {
      Toast.show({
        type: 'error',
        text1: '推送失败，请检查网络',
        position: 'bottom',
      });
    } finally {
      setIsSaving(false);
    }
  }, [deviceId, mode, interval, setConfig]);

  // ─── 手动查询当前位置 ─────────────────────────────────────
  const handlePullLocation = useCallback(async () => {
    setIsPulling(true);
    const timer = setTimeout(() => {
      setIsPulling(false);
      Toast.show({ type: 'error', text1: '查询超时，请重试', position: 'bottom' });
    }, MANUAL_PULL_TIMEOUT_MS);

    try {
      await adminApi.pullLocation(deviceId);
      clearTimeout(timer);
      Toast.show({ type: 'success', text1: '已获取最新位置', position: 'bottom' });
      navigation.navigate('Map' as never);
    } catch {
      clearTimeout(timer);
      Toast.show({ type: 'error', text1: '查询失败，请检查网络', position: 'bottom' });
    } finally {
      setIsPulling(false);
    }
  }, [deviceId, navigation]);

  const isDirty =
    mode !== config?.mode || interval !== config?.interval;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>设备控制</Text>

        {/* 上报模式 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>上报模式</Text>
          {MODE_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.radioItem, mode === opt.value && styles.radioItemActive]}
              onPress={() => setMode(opt.value)}
              activeOpacity={0.8}
            >
              <View style={styles.radioLeft}>
                <View style={[styles.radioCircle, mode === opt.value && styles.radioCircleActive]}>
                  {mode === opt.value && <View style={styles.radioDot} />}
                </View>
                <View>
                  <Text style={[styles.radioLabel, mode === opt.value && styles.radioLabelActive]}>
                    {opt.label}
                  </Text>
                  <Text style={styles.radioDesc}>{opt.desc}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* 自动上报频率（仅 auto 模式显示） */}
        {mode === 'auto' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>上报频率</Text>
            <View style={styles.sliderCard}>
              <Text style={styles.sliderValue}>
                每 <Text style={styles.sliderValueNum}>{interval}</Text> 分钟上报一次
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={60}
                step={1}
                value={interval}
                onValueChange={setInterval}
                minimumTrackTintColor="#3b82f6"
                maximumTrackTintColor="#334155"
                thumbTintColor="#3b82f6"
              />
              <View style={styles.sliderLabels}>
                <Text style={styles.sliderLabelText}>1 分钟</Text>
                <Text style={styles.sliderLabelText}>60 分钟</Text>
              </View>
            </View>
          </View>
        )}

        {/* 手动查询（仅 manual 模式显示） */}
        {mode === 'manual' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>手动查询</Text>
            <TouchableOpacity
              style={[styles.pullBtn, isPulling && styles.pullBtnDisabled]}
              onPress={handlePullLocation}
              disabled={isPulling}
              activeOpacity={0.85}
            >
              {isPulling ? (
                <View style={styles.pullBtnInner}>
                  <ActivityIndicator color="#fff" />
                  <Text style={styles.pullBtnText}>查询中…</Text>
                </View>
              ) : (
                <Text style={styles.pullBtnText}>立即查询当前位置</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* 保存按钮 */}
        <TouchableOpacity
          style={[
            styles.saveBtn,
            (!isDirty || isSaving) && styles.saveBtnDisabled,
          ]}
          onPress={handleSave}
          disabled={!isDirty || isSaving}
          activeOpacity={0.85}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>保存并推送到设备</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 20, gap: 8 },
  pageTitle: {
    color: '#f1f5f9',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  section: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#334155',
    marginBottom: 8,
  },
  radioItemActive: { borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.08)' },
  radioLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: { borderColor: '#3b82f6' },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3b82f6',
  },
  radioLabel: { color: '#94a3b8', fontSize: 15, fontWeight: '600' },
  radioLabelActive: { color: '#f1f5f9' },
  radioDesc: { color: '#475569', fontSize: 12, marginTop: 2 },
  sliderCard: { gap: 8 },
  sliderValue: {
    color: '#94a3b8',
    fontSize: 15,
    textAlign: 'center',
  },
  sliderValueNum: { color: '#3b82f6', fontSize: 22, fontWeight: '800' },
  slider: { width: '100%', height: 40 },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderLabelText: { color: '#475569', fontSize: 12 },
  pullBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
  },
  pullBtnDisabled: { backgroundColor: '#475569' },
  pullBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pullBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  saveBtn: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnDisabled: { backgroundColor: '#334155' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
