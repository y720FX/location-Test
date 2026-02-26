import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';

import MapScreen from '@screens/MapScreen';
import HistoryScreen from '@screens/HistoryScreen';
import ControlScreen from '@screens/ControlScreen';
import SettingsScreen from '@screens/SettingsScreen';
import type { RootTabParamList } from '@appTypes/index';

const Tab = createBottomTabNavigator<RootTabParamList>();

const TAB_CONFIG: Record<
  keyof RootTabParamList,
  { label: string; icon: string; iconFocused: string }
> = {
  Map: { label: '实时地图', icon: 'map-outline', iconFocused: 'map' },
  History: { label: '历史足迹', icon: 'footsteps-outline', iconFocused: 'footsteps' },
  Control: { label: '设备控制', icon: 'settings-outline', iconFocused: 'settings' },
  Settings: { label: '设置', icon: 'person-outline', iconFocused: 'person' },
};

export default function RootNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Map"
      screenOptions={({ route }) => {
        const cfg = TAB_CONFIG[route.name];
        return {
          headerShown: false,
          tabBarStyle: {
            backgroundColor: '#1e293b',
            borderTopColor: '#334155',
            paddingBottom: 4,
          },
          tabBarActiveTintColor: '#3b82f6',
          tabBarInactiveTintColor: '#64748b',
          tabBarLabelStyle: { fontSize: 11, marginTop: 2 },
          tabBarLabel: cfg.label,
          tabBarIcon: ({ focused, color, size }) => (
            <Icon
              name={focused ? cfg.iconFocused : cfg.icon}
              size={size}
              color={color}
            />
          ),
        };
      }}
    >
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Control" component={ControlScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
