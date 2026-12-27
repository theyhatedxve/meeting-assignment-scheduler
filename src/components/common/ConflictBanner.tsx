import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

export function ConflictBanner({
  messages,
}: {
  readonly messages: readonly string[];
}) {
  const { palette } = useAppTheme();
  if (messages.length === 0) return null;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        {
          backgroundColor: palette.warningBg,
          borderColor: palette.warningText,
        },
      ]}
    >
      <AlertTriangle size={18} color={palette.warningText} strokeWidth={2} />
      <View style={styles.textWrap}>
        {messages.map((msg, idx) => (
          <Text
            key={`${idx}-${msg}`}
            style={[styles.text, { color: palette.warningText }]}
          >
            {msg}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    borderWidth: 1,
    borderRadius: RADII.control,
    padding: SPACING.md,
  },
  textWrap: { flex: 1, gap: 4 },
  text: { fontSize: 13, fontWeight: '500', lineHeight: 18 },
});
