import { create } from 'zustand';
import { storage, STORAGE_KEYS } from '@utils/constants';
import type { DeviceConfig, ReportMode } from '@appTypes/index';

interface ConfigState {
  config: DeviceConfig;
  setConfig: (config: Partial<DeviceConfig>) => void;
  loadFromStorage: () => void;
}

const DEFAULT_CONFIG: DeviceConfig = {
  mode: 'auto',
  interval: 5,
};

export const useConfigStore = create<ConfigState>(set => ({
  config: DEFAULT_CONFIG,

  setConfig: (patch) =>
    set(state => {
      const next = { ...state.config, ...patch };
      storage.set(STORAGE_KEYS.DEVICE_CONFIG, JSON.stringify(next));
      return { config: next };
    }),

  loadFromStorage: () => {
    const raw = storage.getString(STORAGE_KEYS.DEVICE_CONFIG);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as DeviceConfig;
        set({ config: parsed });
      } catch {
        set({ config: DEFAULT_CONFIG });
      }
    }
  },
}));

// ─── 模式状态文案映射 ─────────────────────────────────────────
export function getModeLabel(mode: ReportMode, interval: number): string {
  switch (mode) {
    case 'auto':
      return `定位上报中，每 ${interval} 分钟更新`;
    case 'manual':
      return '等待管理者查询中';
    case 'paused':
      return '上报已被暂停';
  }
}
