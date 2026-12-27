import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PILL_SHADOW, RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

export interface SegmentOption<T extends string> {
  readonly key: T;
  readonly label: string;
}

interface SegmentedControlProps<T extends string> {
  readonly options: readonly SegmentOption<T>[];
  readonly value: T;
  readonly onChange: (next: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { palette } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.elevated },
      ]}
    >
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.key)}
            style={({ pressed }) => [
              styles.segment,
              active && !palette.isDark && PILL_SHADOW,
              active && {
                backgroundColor: palette.card,
                borderColor: palette.isDark ? palette.border : 'transparent',
                borderWidth: palette.isDark ? 1 : 0,
              },
              !active && pressed && { opacity: 0.7 },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: active ? palette.accent : palette.textMuted,
                  fontWeight: active ? '700' : '500',
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: RADII.control,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  label: {
    fontSize: 13,
    textAlign: 'center',
  },
});
