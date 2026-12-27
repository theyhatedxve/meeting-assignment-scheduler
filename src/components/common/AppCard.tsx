import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

export function AppCard({
  children,
  style,
}: {
  readonly children: React.ReactNode;
  readonly style?: ViewStyle;
}) {
  const { palette } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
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
