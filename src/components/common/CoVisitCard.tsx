import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Briefcase } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import type { CoVisitDetails } from '../../domain/common/coVisit';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from './AppCard';
import { AppInput } from './AppInput';

interface CoVisitCardProps {
  readonly mode: 'midweek' | 'weekend';
  readonly details: CoVisitDetails;
  readonly onChangeDetails: (next: CoVisitDetails) => void;
}

export function CoVisitCard({
  mode,
  details,
  onChangeDetails,
}: CoVisitCardProps) {
  const { palette } = useAppTheme();

  const subtitle =
    mode === 'midweek'
      ? 'Replaces Congregation Bible Study with the 30-min 1st Service Talk by the Circuit Overseer.'
      : 'Public Talk (30 min) & Concluding Service Talk (30 min) by the Circuit Overseer, with a 30-min Watchtower Study.';

  const talkLabel =
    mode === 'midweek'
      ? '1st Service Talk Theme (30 min)'
      : 'Concluding Service Talk Theme (30 min)';

  return (
    <AppCard
      style={{
        borderColor: palette.accent,
        borderWidth: 1.5,
      }}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: palette.accentSoft },
          ]}
        >
          <Briefcase size={17} color={palette.text} strokeWidth={2} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={[styles.eyebrow, { color: palette.textMuted }]}>
            CIRCUIT OVERSEER VISIT
          </Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            {subtitle}
          </Text>
        </View>
      </View>

      <AppInput
        label="Circuit Overseer Name"
        value={details.circuitOverseerName}
        onChangeText={(circuitOverseerName) =>
          onChangeDetails({ ...details, circuitOverseerName })
        }
        placeholder="e.g. Bro. Juan Dela Cruz"
      />

      <AppInput
        label={talkLabel}
        value={details.serviceTalkTheme}
        onChangeText={(serviceTalkTheme) =>
          onChangeDetails({ ...details, serviceTalkTheme })
        }
        placeholder={
          mode === 'midweek'
            ? 'Enter 1st Service Talk theme'
            : 'Enter Concluding Service Talk theme'
        }
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 17.5,
  },
});
