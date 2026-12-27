import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatPhoneClock(now: Date): string {
  const day = SHORT_DAYS[now.getDay()] ?? '';
  const month = SHORT_MONTHS[now.getMonth()] ?? '';
  const date = now.getDate();
  const rawHour = now.getHours();
  const suffix = rawHour >= 12 ? 'PM' : 'AM';
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  const mins = String(now.getMinutes()).padStart(2, '0');
  return `${day}, ${month} ${date} • ${hour12}:${mins} ${suffix}`;
}

export function LocalClockPill() {
  const { palette } = useAppTheme();
  const [label, setLabel] = useState<string>(() => formatPhoneClock(new Date()));

  useEffect(() => {
    const tick = () => setLabel(formatPhoneClock(new Date()));
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View
      accessibilityLabel={`Local phone date and time: ${label}`}
      style={[
        styles.pill,
        {
          backgroundColor: palette.elevated,
          borderColor: palette.divider,
        },
      ]}
    >
      <Clock size={12} color={palette.textMuted} strokeWidth={2} />
      <Text style={[styles.text, { color: palette.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
