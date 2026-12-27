import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

interface AppInputProps extends TextInputProps {
  readonly label: string;
  readonly error?: string | null;
  readonly leftIcon?: React.ReactNode;
}

export function AppInput({
  label,
  error,
  leftIcon,
  style,
  onFocus,
  onBlur,
  ...rest
}: AppInputProps) {
  const { palette } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? palette.error
    : focused
      ? palette.accent
      : palette.border;

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text>
      <View
        style={[
          styles.fieldBox,
          {
            backgroundColor: palette.bg,
            borderColor,
            borderWidth: focused ? 1.5 : 1,
          },
        ]}
      >
        {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={palette.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: palette.text }, style]}
          {...rest}
        />
      </View>
      {error ? (
        <Text style={[styles.error, { color: palette.error }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.2 },
  fieldBox: {
    minHeight: 48,
    borderRadius: RADII.control,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  iconSlot: { alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: 15,
  },
  error: { fontSize: 12, fontWeight: '500' },
});
