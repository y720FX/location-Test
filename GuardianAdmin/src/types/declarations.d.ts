// process.env 全局类型声明（React Native 通过 Metro 注入）
declare const process: {
  env: {
    APP_ENV?: 'development' | 'staging' | 'production';
    NODE_ENV?: string;
    [key: string]: string | undefined;
  };
};

// react-native-amap3d 依赖 supercluster，该包缺少类型声明
declare module 'supercluster' {
  const supercluster: any;
  export = supercluster;
}

// 部分浏览器/RN 环境缺少 GeolocationPosition 全局类型
interface GeolocationPosition {
  readonly coords: GeolocationCoordinates;
  readonly timestamp: DOMTimeStamp;
}

interface GeolocationCoordinates {
  readonly accuracy: number;
  readonly altitude: number | null;
  readonly altitudeAccuracy: number | null;
  readonly heading: number | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly speed: number | null;
}

type DOMTimeStamp = number;
