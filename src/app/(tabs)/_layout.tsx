import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import {
  BookOpen,
  CalendarDays,
  Settings,
  SlidersHorizontal,
  Users,
} from 'lucide-react-native';
import { RADII } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

function TabIconWrap({
  focused,
  children,
}: {
  readonly focused: boolean;
  readonly children: React.ReactNode;
}) {
  const { palette } = useAppTheme();
  return (
    <View
      style={[
        styles.pill,
        focused && { backgroundColor: palette.accentSoft },
      ]}
    >
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const { palette } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: {
          backgroundColor: palette.card,
          borderTopColor: palette.divider,
          borderTopWidth: 1,
          height: 68,
          paddingBottom: 10,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="technical"
        options={{
          title: 'Technical',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <SlidersHorizontal size={20} color={color} strokeWidth={2} />
            </TabIconWrap>
          ),
        }}
      />
      <Tabs.Screen
        name="midweek"
        options={{
          title: 'Midweek',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <BookOpen size={20} color={color} strokeWidth={2} />
            </TabIconWrap>
          ),
        }}
      />
      <Tabs.Screen
        name="weekend"
        options={{
          title: 'Weekend',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <CalendarDays size={20} color={color} strokeWidth={2} />
            </TabIconWrap>
          ),
        }}
      />
      <Tabs.Screen
        name="publishers"
        options={{
          title: 'Publishers',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <Users size={20} color={color} strokeWidth={2} />
            </TabIconWrap>
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <Settings size={20} color={color} strokeWidth={2} />
            </TabIconWrap>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 44,
    height: 30,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
