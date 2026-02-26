import { create } from 'zustand';
import type { LocationData, SignalLevel } from '@appTypes/index';
import { getSignalLevel } from '@appTypes/index';

interface LocationState {
  current: LocationData | null;
  lastReportedAt: number | null;
  isTracking: boolean;
  signalLevel: SignalLevel;

  setLocation: (data: LocationData) => void;
  setTracking: (tracking: boolean) => void;
  markReported: () => void;
}

export const useLocationStore = create<LocationState>(set => ({
  current: null,
  lastReportedAt: null,
  isTracking: false,
  signalLevel: 'good',

  setLocation: (data) =>
    set({
      current: data,
      signalLevel: getSignalLevel(data.accuracy),
    }),

  setTracking: (tracking) => set({ isTracking: tracking }),

  markReported: () => set({ lastReportedAt: Date.now() }),
}));
