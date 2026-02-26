// process.env 全局类型声明（React Native 通过 Metro 注入）
declare const process: {
  env: {
    APP_ENV?: 'development' | 'staging' | 'production';
    NODE_ENV?: string;
    [key: string]: string | undefined;
  };
};
