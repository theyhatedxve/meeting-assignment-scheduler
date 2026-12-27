import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { StagePublisherPickerModal } from '../../components/common/StagePublisherPickerModal';
import { WeekNavigationCard } from '../../components/common/WeekNavigationCard';
import {
  MidweekHeaderCard,
  type MidweekHeaderPickerField,
} from '../../components/midweek/MidweekHeaderCard';
import { MidweekPartEditorModal } from '../../components/midweek/MidweekPartEditorModal';
import { MidweekSectionCard } from '../../components/midweek/MidweekSectionCard';
import { SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import {
  listMidweekLastAssignedDates,
  listTechnicalAssignmentsOnDate,
  loadMidweekMeetingByWeek,
  saveMidweekMeeting,
} from '../../data/repositories/midweekScheduleRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import { addDays, createId, todayCalendarDate } from '../../domain/common/dates';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import {
  createEmptyMidweekMeeting,
  mondayOfWeek,
  type MidweekHall,
  type MidweekMeeting,
  type MidweekPart,
  type MidweekSection,
} from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

export default function MidweekScreen() {
  const { palette } = useAppTheme();
  const { revision, bumpRevision } = useAppRefresh();
  const router = useRouter();

  const [weekStart, setWeekStart] = useState<string>(() => mondayOfWeek(todayCalendarDate()));
  const [enableAux, setEnableAux] = useState(false);
  const [hall, setHall] = useState<MidweekHall>('main');
  const [meeting, setMeeting] = useState<MidweekMeeting | null>(null);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [lastAssigned, setLastAssigned] = useState<Map<string, string>>(new Map());
  const [techRefs, setTechRefs] = useState<DatedAssignmentRef[]>([]);
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const [partPickRole, setPartPickRole] = useState<'primary' | 'assistant' | null>(null);
  const [headerPickField, setHeaderPickField] = useState<MidweekHeaderPickerField | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const publisherById = useMemo(
    () => new Map(publishers.map((p) => [p.id, p])),
    [publishers],
  );

  const loadWeek = useCallback(async (monday: string) => {
    const [settings, pubs, existing, lastMap] = await Promise.all([
      loadCongregationSettings(),
      listPublishersByScope('midweek', true),
      loadMidweekMeetingByWeek(monday),
      listMidweekLastAssignedDates(),
    ]);
    setEnableAux(settings.enableAuxClass);
    if (!settings.enableAuxClass) setHall('main');
    const resolved =
      existing ??
      createEmptyMidweekMeeting(monday, settings.midweekDay, settings.enableAuxClass);
    const refs = await listTechnicalAssignmentsOnDate(resolved.meetingDate);
    setPublishers(pubs);
    setLastAssigned(lastMap);
    setTechRefs(refs);
    setMeeting(resolved);
  }, []);

  useEffect(() => {
    loadWeek(weekStart);
  }, [loadWeek, weekStart, revision]);

  const handleSave = async (): Promise<boolean> => {
    if (!meeting) return false;
    setSaving(true);
    setStatus(null);
    try {
      const saved = await saveMidweekMeeting(meeting);
      setMeeting(saved);
      bumpRevision();
      setStatus('Midweek schedule saved locally.');
      return true;
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Could not save.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleAddPart = (section: MidweekSection) => {
    if (!meeting) return;
    const newPart: MidweekPart = {
      id: createId('mp'),
      section,
      hall,
      sortOrder: meeting.parts.length + 1,
      title: section === 'ministry' ? 'Student Part' : 'Meeting Part',
      durationMinutes: section === 'ministry' ? 4 : 10,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: section === 'ministry',
    };
    setMeeting({ ...meeting, parts: [...meeting.parts, newPart] });
    setEditingPartId(newPart.id);
  };

  const editingPart = useMemo(
    () => meeting?.parts.find((p) => p.id === editingPartId) ?? null,
    [meeting, editingPartId],
  );

  if (!meeting) {
    return (
      <AppScreen>
        <Text style={{ color: palette.textMuted }}>Loading...</Text>
      </AppScreen>
    );
  }

  const visibleParts = (section: MidweekSection) =>
    meeting.parts.filter((p) => p.section === section && p.hall === hall);

  return (
    <AppScreen>
      <Text style={[styles.title, { color: palette.text }]}>Midweek Scheduler</Text>

      <WeekNavigationCard
        meetingDate={meeting.meetingDate}
        subtitle={`Week of ${meeting.weekStartDate}`}
        specialEvent={meeting.specialEvent}
        onPrevWeek={() => setWeekStart(addDays(weekStart, -7))}
        onNextWeek={() => setWeekStart(addDays(weekStart, 7))}
        onChangeSpecialEvent={(specialEvent) => setMeeting({ ...meeting, specialEvent })}
        showHallToggle={enableAux}
        hall={hall}
        onChangeHall={setHall}
      />

      {meeting.specialEvent === 'assembly' ? (
        <AppCard>
          <Text style={[styles.heading, { color: palette.text }]}>
            No Midweek Meeting — Assembly / Convention Week
          </Text>
        </AppCard>
      ) : (
        <>
          <MidweekHeaderCard
            meeting={meeting}
            enableAux={enableAux}
            publisherById={publisherById}
            onChangeMeeting={setMeeting}
            onPickField={setHeaderPickField}
          />
          <MidweekSectionCard
            section="treasures"
            parts={visibleParts('treasures')}
            publisherById={publisherById}
            onPressPart={(p) => setEditingPartId(p.id)}
            onAddPart={handleAddPart}
          />
          <MidweekSectionCard
            section="ministry"
            parts={visibleParts('ministry')}
            publisherById={publisherById}
            onPressPart={(p) => setEditingPartId(p.id)}
            onAddPart={handleAddPart}
          />
          {hall === 'main' ? (
            <MidweekSectionCard
              section="living"
              parts={visibleParts('living')}
              publisherById={publisherById}
              onPressPart={(p) => setEditingPartId(p.id)}
              onAddPart={handleAddPart}
            />
          ) : null}
        </>
      )}

      <View style={styles.actions}>
        <AppButton label="Save Midweek Week" onPress={handleSave} loading={saving} />
        <AppButton
          label="Preview S-140 & S-89 Slips (PNG / PDF)"
          variant="secondary"
          onPress={async () => {
            const ok = await handleSave();
            if (ok) {
              router.push({ pathname: '/preview/midweek', params: { weekStart } });
            }
          }}
        />
      </View>

      {status ? <Text style={[styles.status, { color: palette.success }]}>{status}</Text> : null}

      <MidweekPartEditorModal
        visible={editingPart !== null && partPickRole === null}
        part={editingPart}
        publisherById={publisherById}
        onPickPublisher={setPartPickRole}
        onSave={(updated) =>
          setMeeting({
            ...meeting,
            parts: meeting.parts.map((p) => (p.id === updated.id ? updated : p)),
          })
        }
        onDelete={(id) =>
          setMeeting({ ...meeting, parts: meeting.parts.filter((p) => p.id !== id) })
        }
        onClose={() => setEditingPartId(null)}
      />

      <StagePublisherPickerModal
        visible={headerPickField !== null || partPickRole !== null}
        title={partPickRole ? 'Select Publisher for Part' : 'Select Publisher'}
        meetingDate={meeting.meetingDate}
        currentSource="midweek"
        selectedPublisherId={
          partPickRole && editingPart
            ? partPickRole === 'primary'
              ? editingPart.primaryPublisherId
              : editingPart.assistantPublisherId
            : headerPickField === 'chairman'
              ? meeting.chairmanPublisherId
              : headerPickField === 'auxCounselor'
                ? meeting.auxCounselorPublisherId
                : headerPickField === 'openingPrayer'
                  ? meeting.openingPrayerPublisherId
                  : meeting.closingPrayerPublisherId
        }
        publishers={publishers}
        lastAssignedById={lastAssigned}
        otherDayRefs={techRefs}
        onSelect={(pubId) => {
          if (partPickRole && editingPart) {
            const updated: MidweekPart =
              partPickRole === 'primary'
                ? { ...editingPart, primaryPublisherId: pubId }
                : { ...editingPart, assistantPublisherId: pubId };
            setMeeting({
              ...meeting,
              parts: meeting.parts.map((p) => (p.id === updated.id ? updated : p)),
            });
            setPartPickRole(null);
            return;
          }
          if (headerPickField === 'chairman') setMeeting({ ...meeting, chairmanPublisherId: pubId });
          if (headerPickField === 'auxCounselor') setMeeting({ ...meeting, auxCounselorPublisherId: pubId });
          if (headerPickField === 'openingPrayer') setMeeting({ ...meeting, openingPrayerPublisherId: pubId });
          if (headerPickField === 'closingPrayer') setMeeting({ ...meeting, closingPrayerPublisherId: pubId });
          setHeaderPickField(null);
        }}
        onClose={() => {
          setHeaderPickField(null);
          setPartPickRole(null);
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, paddingTop: 4 },
  heading: { fontSize: 16, fontWeight: '600' },
  actions: { gap: SPACING.sm },
  status: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
