import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppButton } from '../../components/common/AppButton';
import { AppScreen } from '../../components/common/AppScreen';
import { ConflictBanner } from '../../components/common/ConflictBanner';
import { TechnicalDateCard } from '../../components/technical/TechnicalDateCard';
import { TechnicalPickerModal } from '../../components/technical/TechnicalPickerModal';
import { TechnicalSlotListCard } from '../../components/technical/TechnicalSlotListCard';
import { SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import {
  listAllTechnicalSchedules,
  listStageAssignmentsOnDate,
  loadTechnicalSchedule,
  saveTechnicalSchedule,
} from '../../data/repositories/technicalScheduleRepo';
import {
  addDays,
  isCalendarDate,
  nextWeekdayDate,
} from '../../domain/common/dates';
import {
  findSameDayConflicts,
  type DatedAssignmentRef,
} from '../../domain/conflicts/sameDayConflicts';
import type { Publisher } from '../../domain/publishers/types';
import {
  emptyTaskAssignments,
  evaluateTechnicalCandidate,
  TASK_SLOTS,
  type TaskAssignments,
  type TaskSlot,
  type TechnicalMeetingType,
  type TechnicalSchedule,
} from '../../domain/technical/assignments';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

export default function TechnicalScreen() {
  const { palette } = useAppTheme();
  const { revision, bumpRevision } = useAppRefresh();
  const router = useRouter();

  const [meetingType, setMeetingType] = useState<TechnicalMeetingType>('midweek');
  const [meetingDate, setMeetingDate] = useState<string>(() => nextWeekdayDate(3));
  const [dateText, setDateText] = useState<string>(meetingDate);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [allSchedules, setAllSchedules] = useState<TechnicalSchedule[]>([]);
  const [stageRefs, setStageRefs] = useState<DatedAssignmentRef[]>([]);
  const [savedAssignments, setSavedAssignments] = useState<TaskAssignments>(emptyTaskAssignments);
  const [draft, setDraft] = useState<TaskAssignments>(emptyTaskAssignments);
  const [activeSlot, setActiveSlot] = useState<TaskSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const isDirty = useMemo(
    () => TASK_SLOTS.some((slot) => draft[slot.key] !== savedAssignments[slot.key]),
    [draft, savedAssignments],
  );

  const assignedCount = useMemo(
    () => TASK_SLOTS.filter((slot) => draft[slot.key] !== null).length,
    [draft],
  );

  const publisherById = useMemo(
    () => new Map(publishers.map((p) => [p.id, p])),
    [publishers],
  );

  const loadData = useCallback(async (type: TechnicalMeetingType, date: string) => {
    const [pubs, schedules, current, stage] = await Promise.all([
      listPublishersByScope('technical', true),
      listAllTechnicalSchedules(),
      loadTechnicalSchedule(type, date),
      listStageAssignmentsOnDate(date),
    ]);
    setPublishers(pubs);
    setAllSchedules(schedules);
    setStageRefs(stage);
    const loaded = current?.assignments ?? emptyTaskAssignments();
    setSavedAssignments(loaded);
    setDraft(loaded);
  }, []);

  useEffect(() => {
    loadData(meetingType, meetingDate);
  }, [loadData, meetingType, meetingDate, revision]);

  const confirmSwitch = (applyChange: () => void) => {
    if (!isDirty) {
      applyChange();
      return;
    }
    Alert.alert('Unsaved Changes', 'Save your changes before switching meetings?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: applyChange },
      {
        text: 'Save',
        onPress: async () => {
          const ok = await handleSave();
          if (ok) applyChange();
        },
      },
    ]);
  };

  const handleTypeChange = (nextType: TechnicalMeetingType) => {
    if (nextType === meetingType) return;
    confirmSwitch(async () => {
      const settings = await loadCongregationSettings();
      const targetDay =
        nextType === 'midweek' ? settings.midweekDay : settings.weekendDay;
      const nextDate = nextWeekdayDate(targetDay);
      setMeetingType(nextType);
      setMeetingDate(nextDate);
      setDateText(nextDate);
      setStatus(null);
    });
  };

  const shiftWeek = (deltaDays: number) => {
    confirmSwitch(() => {
      const next = addDays(meetingDate, deltaDays);
      setMeetingDate(next);
      setDateText(next);
      setStatus(null);
    });
  };

  const applyDateText = () => {
    if (!isCalendarDate(dateText)) {
      Alert.alert('Invalid Date', 'Please enter a valid date in YYYY-MM-DD format.');
      setDateText(meetingDate);
      return;
    }
    if (dateText === meetingDate) return;
    confirmSwitch(() => {
      setMeetingDate(dateText);
      setStatus(null);
    });
  };

  const handleSave = async (): Promise<boolean> => {
    setSaving(true);
    setStatus(null);
    try {
      const saved = await saveTechnicalSchedule({
        meetingType,
        meetingDate,
        assignments: draft,
      });
      setSavedAssignments(saved.assignments);
      setDraft(saved.assignments);
      bumpRevision();
      setStatus('Assignments saved locally.');
      return true;
    } catch (err) {
      Alert.alert(
        'Cannot Save',
        err instanceof Error ? err.message : 'Could not save assignments.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async () => {
    if (isDirty) {
      const ok = await handleSave();
      if (!ok) return;
    }
    router.push({
      pathname: '/preview/technical',
      params: { meetingType, meetingDate },
    });
  };

  const activeSoftWarnings = useMemo(() => {
    const warnings: string[] = [];
    for (const slot of TASK_SLOTS) {
      const id = draft[slot.key];
      if (!id) continue;
      const pub = publisherById.get(id);
      if (!pub) continue;
      const hits = findSameDayConflicts(pub.displayName, meetingDate, stageRefs, 'technical');
      for (const hit of hits) {
        warnings.push(`${pub.displayName} (${slot.label}): ${hit.message}`);
      }
    }
    return warnings;
  }, [draft, meetingDate, publisherById, stageRefs]);

  const pickerCandidates = useMemo(() => {
    if (!activeSlot) return [];
    return publishers.map((pub) =>
      evaluateTechnicalCandidate(
        pub,
        meetingType,
        meetingDate,
        activeSlot,
        allSchedules,
        draft,
        findSameDayConflicts(pub.displayName, meetingDate, stageRefs, 'technical'),
      ),
    );
  }, [activeSlot, allSchedules, draft, meetingDate, meetingType, publishers, stageRefs]);

  const activeSlotLabel =
    TASK_SLOTS.find((s) => s.key === activeSlot)?.label ?? '';

  return (
    <AppScreen>
      <Text style={[styles.title, { color: palette.text }]}>
        Technical Assignments
      </Text>

      <TechnicalDateCard
        meetingType={meetingType}
        meetingDate={meetingDate}
        dateText={dateText}
        onChangeType={handleTypeChange}
        onShiftWeek={shiftWeek}
        onChangeDateText={setDateText}
        onCommitDateText={applyDateText}
      />

      <ConflictBanner messages={activeSoftWarnings} />

      <TechnicalSlotListCard
        assignments={draft}
        publisherById={publisherById}
        assignedCount={assignedCount}
        isDirty={isDirty}
        onPressSlot={setActiveSlot}
      />

      <View style={styles.actions}>
        <AppButton
          label={isDirty ? 'Save Assignments' : 'Saved'}
          onPress={handleSave}
          loading={saving}
          disabled={!isDirty}
        />
        <AppButton
          label={isDirty ? 'Save & Preview (PNG / PDF)' : 'Preview & Share (PNG / PDF)'}
          variant="secondary"
          onPress={handlePreview}
          disabled={saving}
        />
      </View>

      {status ? (
        <Text style={[styles.status, { color: palette.success }]}>{status}</Text>
      ) : null}

      <TechnicalPickerModal
        visible={activeSlot !== null}
        slotLabel={activeSlotLabel}
        selectedPublisherId={activeSlot ? draft[activeSlot] : null}
        candidates={pickerCandidates}
        onSelect={(publisherId) => {
          if (!activeSlot) return;
          setDraft((prev) => ({ ...prev, [activeSlot]: publisherId }));
          setStatus(null);
        }}
        onClose={() => setActiveSlot(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, paddingTop: 4 },
  actions: { gap: SPACING.sm },
  status: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
