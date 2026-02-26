import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { clientApi } from '@services/api';
import { getCurrentLocation } from '@services/locationService';
import { storage, STORAGE_KEYS, SOS_COOLDOWN_MS } from '@utils/constants';

export default function SOSButton() {
  const [isCooling, setIsCooling] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const triggerPressAnimation = useCallback(() => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.92,
        duration: 80,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim]);

  const handlePress = useCallback(() => {
    if (isCooling || isLoading) return;
    triggerPressAnimation();

    Alert.alert(
      '确认发送 SOS',
      '确认向管理者发送紧急位置？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确认发送',
          style: 'destructive',
          onPress: sendSOS,
        },
      ],
      { cancelable: false },
    );
  }, [isCooling, isLoading, triggerPressAnimation]);

  const sendSOS = async () => {
    setIsLoading(true);
    try {
      const location = await getCurrentLocation();
      const deviceId = storage.getString(STORAGE_KEYS.DEVICE_ID) ?? '';

      await clientApi.sendSOS({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        deviceId,
        timestamp: Date.now(),
      });

      Toast.show({
        type: 'success',
        text1: '已向管理者发送求救信号',
        position: 'bottom',
      });

      setIsCooling(true);
      setTimeout(() => setIsCooling(false), SOS_COOLDOWN_MS);
    } catch {
      Toast.show({
        type: 'error',
        text1: '发送失败，请检查网络',
        position: 'bottom',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const disabled = isCooling || isLoading;

  return (
    <View style={styles.wrapper}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={handlePress}
          activeOpacity={0.85}
          disabled={disabled}
          accessibilityLabel="SOS 紧急求救"
          accessibilityRole="button"
        >
          <Text style={styles.label}>
            {isLoading ? '发送中…' : isCooling ? '已发送' : 'SOS'}
          </Text>
          <Text style={styles.subLabel}>
            {isCooling ? '请勿重复发送' : '紧急求救'}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingBottom: 32,
    paddingTop: 16,
  },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
  },
  buttonDisabled: {
    backgroundColor: '#6b7280',
    shadowOpacity: 0,
  },
  label: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 2,
  },
  subLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 2,
  },
});
