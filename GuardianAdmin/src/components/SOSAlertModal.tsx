import React, { useCallback, useEffect, useRef } from 'react';
import {
  Alert,
  Animated,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import dayjs from 'dayjs';
import Toast from 'react-native-toast-message';
import { useSOSStore } from '@stores/sosStore';
import { adminApi } from '@services/api';

interface Props {
  onViewOnMap: (lat: number, lng: number) => void;
}

export default function SOSAlertModal({ onViewOnMap }: Props) {
  const { isVisible, pendingEvent, dismissSOS } = useSOSStore();
  const flashAnim = useRef(new Animated.Value(1)).current;

  // 红色闪烁动画
  useEffect(() => {
    if (!isVisible) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 0.6,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [isVisible, flashAnim]);

  const handleViewOnMap = useCallback(() => {
    if (!pendingEvent) return;
    onViewOnMap(pendingEvent.location.lat, pendingEvent.location.lng);
    dismissSOS();
  }, [pendingEvent, onViewOnMap, dismissSOS]);

  const handleCallPhone = useCallback(() => {
    if (!pendingEvent?.phone) {
      Alert.alert('提示', '未绑定手机号');
      return;
    }
    Linking.openURL(`tel:${pendingEvent.phone}`);
  }, [pendingEvent]);

  const handleAcknowledge = useCallback(async () => {
    if (!pendingEvent) return;
    try {
      await adminApi.acknowledgeSOS(pendingEvent.sosId, pendingEvent.deviceId);
      Toast.show({ type: 'success', text1: 'SOS 已标记为处理完成' });
    } catch {
      Toast.show({ type: 'error', text1: '确认失败，请重试' });
    } finally {
      dismissSOS();
    }
  }, [pendingEvent, dismissSOS]);

  if (!pendingEvent) return null;

  return (
    <Modal visible={isVisible} transparent animationType="fade" statusBarTranslucent>
      {/* 全屏红色遮罩 */}
      <Animated.View style={[styles.overlay, { opacity: flashAnim }]} />
      <View style={styles.centeredView}>
        {/* 白色卡片 */}
        <View style={styles.card}>
          <Text style={styles.title}>🆘 紧急求救</Text>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.label}>设备</Text>
            <Text style={styles.value}>{pendingEvent.deviceName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>时间</Text>
            <Text style={styles.value}>
              {dayjs(pendingEvent.triggeredAt).format('MM-DD HH:mm:ss')}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>位置</Text>
            <Text style={styles.value} numberOfLines={2}>
              {pendingEvent.location.address ??
                `${pendingEvent.location.lat.toFixed(5)}, ${pendingEvent.location.lng.toFixed(5)}`}
            </Text>
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[styles.btn, styles.btnPrimary]}
              onPress={handleViewOnMap}
            >
              <Text style={styles.btnPrimaryText}>查看位置</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnSecondary]}
              onPress={handleCallPhone}
            >
              <Text style={styles.btnSecondaryText}>拨打电话</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnOutline]}
              onPress={handleAcknowledge}
            >
              <Text style={styles.btnOutlineText}>已处理</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 10,
    gap: 8,
  },
  label: {
    color: '#94a3b8',
    fontSize: 14,
    width: 40,
  },
  value: {
    color: '#1e293b',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  buttonGroup: {
    marginTop: 20,
    gap: 10,
  },
  btn: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimary: {
    backgroundColor: '#dc2626',
  },
  btnPrimaryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  btnSecondary: {
    backgroundColor: '#2563eb',
  },
  btnSecondaryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  btnOutline: {
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  btnOutlineText: {
    color: '#64748b',
    fontWeight: '600',
    fontSize: 16,
  },
});
