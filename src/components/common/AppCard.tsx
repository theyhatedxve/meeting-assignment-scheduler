import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

export function AppCard({
  children,
  style,
  tonal = false,
}: {
  readonly children: React.ReactNode;
  readonly style?: ViewStyle;
  readonly tonal?: boolean;
}) {
  const { palette } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        !palette.isDark && !tonal && CARD_SHADOW,
        {
          backgroundColor: tonal ? palette.elevated : palette.card,
          borderColor: palette.divider,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
});
