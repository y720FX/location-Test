import { create } from 'zustand';
import type { SOSEvent } from '@appTypes/index';

interface SOSState {
  pendingEvent: SOSEvent | null;
  isVisible: boolean;

  showSOS: (event: SOSEvent) => void;
  dismissSOS: () => void;
}

export const useSOSStore = create<SOSState>(set => ({
  pendingEvent: null,
  isVisible: false,

  showSOS: (event) => set({ pendingEvent: event, isVisible: true }),

  dismissSOS: () => set({ isVisible: false, pendingEvent: null }),
}));
