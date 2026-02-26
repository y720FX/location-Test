import { vi } from 'vitest';

// 全局设置测试环境
process.env.NODE_ENV = 'test';

// 每个测试后清除所有 mock
afterEach(() => {
  vi.clearAllMocks();
});
