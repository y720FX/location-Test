/**
 * react-native-amap3d 最小类型声明
 * 用于绕过该库内部的类型检查错误（依赖 @types/supercluster 未安装）
 */
declare module 'react-native-amap3d' {
  import { Component } from 'react';
  import { ViewStyle } from 'react-native';

  export interface LatLng {
    latitude: number;
    longitude: number;
  }

  export interface CameraPosition {
    target?: LatLng;
    zoom?: number;
    bearing?: number;
    tilt?: number;
  }

  export interface MapViewProps {
    style?: ViewStyle | ViewStyle[];
    mapType?: 0 | 1 | 2 | 3 | 4;
    initialCameraPosition?: CameraPosition;
    scrollGesturesEnabled?: boolean;
    zoomGesturesEnabled?: boolean;
    rotateGesturesEnabled?: boolean;
    tiltGesturesEnabled?: boolean;
    onCameraMove?: (event: { nativeEvent: { cameraPosition: CameraPosition } }) => void;
    onCameraIdle?: (event: { nativeEvent: { cameraPosition: CameraPosition } }) => void;
    children?: React.ReactNode;
  }

  export class MapView extends Component<MapViewProps> {
    moveCamera(position: CameraPosition, duration?: number): void;
  }

  export interface MarkerProps {
    position: LatLng;
    title?: string;
    snippet?: string;
    draggable?: boolean;
    onPress?: () => void;
    children?: React.ReactNode;
  }

  export class Marker extends Component<MarkerProps> {}

  export interface PolylineProps {
    points: LatLng[];
    width?: number;
    color?: string;
    dotted?: boolean;
    geodesic?: boolean;
    children?: React.ReactNode;
  }

  export class Polyline extends Component<PolylineProps> {}

  export interface PolygonProps {
    points: LatLng[];
    fillColor?: string;
    strokeColor?: string;
    strokeWidth?: number;
    children?: React.ReactNode;
  }

  export class Polygon extends Component<PolygonProps> {}

  export interface CircleProps {
    center: LatLng;
    radius: number;
    fillColor?: string;
    strokeColor?: string;
    strokeWidth?: number;
  }

  export class Circle extends Component<CircleProps> {}

  export const AMapSdk: {
    init: (apiKey: string) => Promise<void>;
  };
}
