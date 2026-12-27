import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Share2 } from 'lucide-react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppScreen } from '../../components/common/AppScreen';
import { ConflictBanner } from '../../components/common/ConflictBanner';
import { LocalClockPill } from '../../components/common/LocalClockPill';
import { TechnicalDateCard } from '../../components/technical/TechnicalDateCard';
import { TechnicalPickerModal } from '../../components/technical/TechnicalPickerModal';
import { TechnicalSlotListCard } from '../../components/technical/TechnicalSlotListCard';
import { RADII, SPACING } from '../../constants/theme';
import {
  emptyTaskAssignments,
  TASK_SLOTS,
  type TaskSlot,
} from '../../domain/technical/assignments';
import { useTechnicalSchedule } from '../../hooks/useTechnicalSchedule';
import { useAppTheme } from '../../state/ThemeContext';

export default function TechnicalScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const tech = useTechnicalSchedule();
  const [activeSlot, setActiveSlot] = useState<TaskSlot | null>(null);

  const pickerCandidates = useMemo(
    () => tech.getCandidatesForSlot(activeSlot),
    [activeSlot, tech],
  );

  const activeSlotLabel =
    TASK_SLOTS.find((s) => s.key === activeSlot)?.label ?? '';

  const handlePreview = async () => {
    if (tech.isDirty) {
      const ok = await tech.handleSave();
      if (!ok) return;
    }
    router.push({
      pathname: '/preview/technical',
      params: {
        meetingType: tech.meetingType,
        meetingDate: tech.meetingDate,
      },
    });
  };

  return (
    <AppScreen>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.text }]}>Technical</Text>
          <LocalClockPill />
        </View>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Tap any duty tile to assign • 7-day cooldown enforced
        </Text>
      </View>

      <TechnicalDateCard
        meetingType={tech.meetingType}
        meetingDate={tech.meetingDate}
        dateText={tech.dateText}
        assignedCount={tech.assignedCount}
        isDirty={tech.isDirty}
        onChangeType={tech.handleTypeChange}
        onShiftWeek={tech.shiftWeek}
        onChangeDateText={tech.setDateText}
        onCommitDateText={tech.applyDateText}
      />

      <ConflictBanner messages={tech.activeSoftWarnings} />

      <TechnicalSlotListCard
        assignments={tech.draft}
        publisherById={tech.publisherById}
        assignedCount={tech.assignedCount}
        onPressSlot={setActiveSlot}
        onAutoFill={tech.handleAutoFill}
        onClearAll={() => {
          tech.setDraft(emptyTaskAssignments());
          tech.setStatus(null);
        }}
      />

      {tech.status ? (
        <View style={[styles.toast, { backgroundColor: palette.elevated }]}>
          <Text style={[styles.toastText, { color: palette.text }]}>
            {tech.status}
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          label={tech.isDirty ? 'Save Schedule' : 'Saved'}
          icon={<Check size={17} color={palette.onAccent} strokeWidth={2.2} />}
          onPress={tech.handleSave}
          loading={tech.saving}
          disabled={!tech.isDirty}
          style={styles.actionBtn}
        />
        <AppButton
          label="Share"
          variant="secondary"
          icon={<Share2 size={16} color={palette.text} strokeWidth={2} />}
          onPress={handlePreview}
          disabled={tech.saving}
          style={styles.shareBtn}
        />
      </View>

      <TechnicalPickerModal
        visible={activeSlot !== null}
        slotLabel={activeSlotLabel}
        selectedPublisherId={activeSlot ? tech.draft[activeSlot] : null}
        candidates={pickerCandidates}
        onSelect={(publisherId) => {
          if (!activeSlot) return;
          tech.setDraft((prev) => ({ ...prev, [activeSlot]: publisherId }));
          tech.setStatus(null);
        }}
        onClose={() => setActiveSlot(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: 3, paddingTop: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, flexWrap: 'wrap' },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 13 },
  toast: {
    borderRadius: RADII.control,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    alignItems: 'center',
  },
  toastText: { fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: SPACING.sm },
  actionBtn: { flex: 1.5 },
  shareBtn: { flex: 1 },
});
