import React from 'react';
import { Tabs } from 'expo-router';
import {
  FloatingTabBar,
  type FloatingTabBarProps,
} from '../../components/navigation/FloatingTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => (
        <FloatingTabBar {...(props as unknown as FloatingTabBarProps)} />
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="technical" options={{ title: 'Technical' }} />
      <Tabs.Screen name="midweek" options={{ title: 'Midweek' }} />
      <Tabs.Screen name="weekend" options={{ title: 'Weekend' }} />
      <Tabs.Screen name="publishers" options={{ title: 'Publishers' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
