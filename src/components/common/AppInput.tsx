import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

interface AppInputProps extends TextInputProps {
  readonly label: string;
  readonly error?: string | null;
}

export function AppInput({ label, error, style, ...rest }: AppInputProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <TextInput
        placeholderTextColor={palette.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: palette.card,
            color: palette.text,
            borderColor: error ? palette.error : palette.border,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[styles.error, { color: palette.error }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: SPACING.xs },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: RADII.control,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: 15,
  },
  error: { fontSize: 12, fontWeight: '500' },
});
