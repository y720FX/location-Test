import { create } from 'zustand';
import type { DeviceStatus, DeviceConfig, LocationPoint } from '@appTypes/index';

interface DeviceState {
  status: DeviceStatus | null;
  config: DeviceConfig | null;
  wsConnected: boolean;
  isPolling: boolean;

  setStatus: (status: DeviceStatus) => void;
  updateLocation: (point: LocationPoint) => void;
  setConfig: (config: DeviceConfig) => void;
  setWsConnected: (connected: boolean) => void;
  setPolling: (polling: boolean) => void;
}

export const useDeviceStore = create<DeviceState>(set => ({
  status: null,
  config: null,
  wsConnected: false,
  isPolling: false,

  setStatus: (status) => set({ status }),

  updateLocation: (point) =>
    set(state => {
      if (!state.status) return {};
      return {
        status: { ...state.status, location: point },
      };
    }),

  setConfig: (config) => set({ config }),

  setWsConnected: (connected) => set({ wsConnected: connected }),

  setPolling: (polling) => set({ isPolling: polling }),
}));
