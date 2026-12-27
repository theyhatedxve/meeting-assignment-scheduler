import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  BookOpen,
  CalendarDays,
  Settings,
  SlidersHorizontal,
  Users,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

interface TabRoute {
  readonly key: string;
  readonly name: string;
  readonly params?: object;
}

export interface FloatingTabBarProps {
  readonly state: {
    readonly index: number;
    readonly routes: readonly TabRoute[];
  };
  readonly descriptors: Record<
    string,
    { readonly options?: { readonly title?: string } } | undefined
  >;
  readonly navigation?: {
    readonly emit?: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented?: boolean };
    readonly navigate?: (name: string, params?: object) => void;
  };
}

function TabIcon({
  name,
  color,
}: {
  readonly name: string;
  readonly color: string;
}) {
  if (name === 'technical') {
    return <SlidersHorizontal size={19} color={color} strokeWidth={2.1} />;
  }
  if (name === 'midweek') {
    return <BookOpen size={19} color={color} strokeWidth={2.1} />;
  }
  if (name === 'weekend') {
    return <CalendarDays size={19} color={color} strokeWidth={2.1} />;
  }
  if (name === 'publishers') {
    return <Users size={19} color={color} strokeWidth={2.1} />;
  }
  return <Settings size={19} color={color} strokeWidth={2.1} />;
}

export function FloatingTabBar({
  state,
  descriptors,
  navigation,
}: FloatingTabBarProps) {
  const { palette } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View
        style={[
          styles.dock,
          {
            backgroundColor: palette.card,
            borderColor: palette.border,
          },
          !palette.isDark && styles.lightShadow,
        ]}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const options = descriptors[route.key]?.options;
          const label =
            typeof options?.title === 'string' ? options.title : route.name;

          const onPress = () => {
            const event = navigation?.emit?.({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (isFocused || event?.defaultPrevented) return;
            if (navigation?.navigate) {
              navigation.navigate(route.name, route.params);
            } else {
              router.navigate(`/(tabs)/${route.name}` as Href);
            }
          };

          const fg = isFocused ? palette.onAccent : palette.textMuted;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={({ pressed }) => [
                styles.item,
                isFocused && { backgroundColor: palette.accent },
                !isFocused && pressed && { backgroundColor: palette.pressed },
                { transform: [{ scale: pressed ? 0.95 : 1 }] },
              ]}
            >
              <TabIcon name={route.name} color={fg} />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: fg,
                    fontWeight: isFocused ? '700' : '500',
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.pill,
    borderWidth: 1,
    padding: 6,
    gap: 4,
  },
  lightShadow: Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 18,
    },
    android: { elevation: 8 },
    default: {},
  }),
  item: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    gap: 2,
  },
  label: {
    fontSize: 10,
    letterSpacing: -0.1,
  },
});
