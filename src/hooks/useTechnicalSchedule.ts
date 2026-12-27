import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { loadCongregationSettings } from '../data/repositories/congregationRepo';
import { listPublishersByScope } from '../data/repositories/publisherRepo';
import {
  listAllTechnicalSchedules,
  listStageAssignmentsOnDate,
  loadTechnicalSchedule,
  saveTechnicalSchedule,
} from '../data/repositories/technicalScheduleRepo';
import { addDays, isCalendarDate, nextWeekdayDate } from '../domain/common/dates';
import {
  findSameDayConflicts,
  type DatedAssignmentRef,
} from '../domain/conflicts/sameDayConflicts';
import type { Publisher } from '../domain/publishers/types';
import {
  emptyTaskAssignments,
  evaluateTechnicalCandidate,
  TASK_SLOTS,
  type TaskAssignments,
  type TaskSlot,
  type TechnicalMeetingType,
  type TechnicalSchedule,
} from '../domain/technical/assignments';
import { autoFillTechnicalDraft } from '../domain/technical/autoFill';
import { useAppRefresh } from '../state/AppRefreshContext';

export function useTechnicalSchedule() {
  const { revision, bumpRevision } = useAppRefresh();

  const [meetingType, setMeetingType] = useState<TechnicalMeetingType>('midweek');
  const [meetingDate, setMeetingDate] = useState<string>(() => nextWeekdayDate(3));
  const [dateText, setDateText] = useState<string>(meetingDate);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [allSchedules, setAllSchedules] = useState<TechnicalSchedule[]>([]);
  const [stageRefs, setStageRefs] = useState<DatedAssignmentRef[]>([]);
  const [savedAssignments, setSavedAssignments] = useState<TaskAssignments>(emptyTaskAssignments);
  const [draft, setDraft] = useState<TaskAssignments>(emptyTaskAssignments);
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
      setStatus('Schedule saved locally.');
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

  const handleAutoFill = () => {
    const result = autoFillTechnicalDraft(
      draft,
      publishers,
      meetingType,
      meetingDate,
      allSchedules,
    );
    if (result.filledCount === 0) {
      Alert.alert(
        'No Eligible Publishers',
        'Add active brothers with standings in the Publishers tab, or check 7-day cooldowns.',
      );
      return;
    }
    setDraft(result.assignments);
    setStatus(
      `Auto-filled ${result.filledCount} slot${result.filledCount === 1 ? '' : 's'}. Tap Save to keep.`,
    );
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

  const getCandidatesForSlot = useCallback(
    (slot: TaskSlot | null) => {
      if (!slot) return [];
      return publishers.map((pub) =>
        evaluateTechnicalCandidate(
          pub,
          meetingType,
          meetingDate,
          slot,
          allSchedules,
          draft,
          findSameDayConflicts(pub.displayName, meetingDate, stageRefs, 'technical'),
        ),
      );
    },
    [allSchedules, draft, meetingDate, meetingType, publishers, stageRefs],
  );

  return {
    meetingType,
    meetingDate,
    dateText,
    setDateText,
    draft,
    setDraft,
    isDirty,
    assignedCount,
    publisherById,
    saving,
    status,
    setStatus,
    activeSoftWarnings,
    handleTypeChange,
    shiftWeek,
    applyDateText,
    handleSave,
    handleAutoFill,
    getCandidatesForSlot,
  };
}
