import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Download } from 'lucide-react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppInput } from '../../components/common/AppInput';
import { AppScreen } from '../../components/common/AppScreen';
import { StagePublisherPickerModal } from '../../components/common/StagePublisherPickerModal';
import { WeekNavigationCard } from '../../components/common/WeekNavigationCard';
import { WeekendPublicTalkCard } from '../../components/weekend/WeekendPublicTalkCard';
import { WeekendWatchtowerCard } from '../../components/weekend/WeekendWatchtowerCard';
import { SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import { listTechnicalAssignmentsOnDate } from '../../data/repositories/midweekScheduleRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import {
  listWeekendLastAssignedDates,
  loadWeekendMeeting,
  saveWeekendMeeting,
} from '../../data/repositories/weekendScheduleRepo';
import { addDays, nextWeekdayDate } from '../../domain/common/dates';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import type { Publisher } from '../../domain/publishers/types';
import type { StageRoleKey } from '../../domain/roles/roleEligibility';
import {
  createEmptyWeekendMeeting,
  type WeekendMeeting,
} from '../../domain/weekend/types';
import { fetchWolWeekendProgram } from '../../services/wolImportService';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

type PickerField =
  | 'chairman'
  | 'openingPrayer'
  | 'speaker'
  | 'wtConductor'
  | 'wtReader'
  | 'closingPrayer';

const FIELD_ROLE: Record<PickerField, StageRoleKey> = {
  chairman: 'weekend-chairman',
  openingPrayer: 'weekend-prayer',
  speaker: 'weekend-speaker',
  wtConductor: 'weekend-wt-conductor',
  wtReader: 'weekend-wt-reader',
  closingPrayer: 'weekend-prayer',
};

export default function WeekendScreen() {
  const { palette } = useAppTheme();
  const { revision, bumpRevision } = useAppRefresh();
  const router = useRouter();

  const [meetingDate, setMeetingDate] = useState<string>(() => nextWeekdayDate(7));
  const [meeting, setMeeting] = useState<WeekendMeeting | null>(null);
  const [speakerMode, setSpeakerMode] = useState<'local' | 'visiting'>('local');
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [lastAssigned, setLastAssigned] = useState<Map<string, string>>(new Map());
  const [techRefs, setTechRefs] = useState<DatedAssignmentRef[]>([]);
  const [activeField, setActiveField] = useState<PickerField | null>(null);
  const [saving, setSaving] = useState(false);
  const [fetchingWol, setFetchingWol] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const publisherById = useMemo(
    () => new Map(publishers.map((p) => [p.id, p])),
    [publishers],
  );

  const loadData = useCallback(async (date: string) => {
    const [pubs, existing, lastMap, refs] = await Promise.all([
      listPublishersByScope('weekend', true),
      loadWeekendMeeting(date),
      listWeekendLastAssignedDates(),
      listTechnicalAssignmentsOnDate(date),
    ]);
    const resolved = existing ?? createEmptyWeekendMeeting(date);
    setPublishers(pubs);
    setLastAssigned(lastMap);
    setTechRefs(refs);
    setMeeting(resolved);
    setSpeakerMode(resolved.visitingSpeakerName ? 'visiting' : 'local');
  }, []);

  useEffect(() => {
    (async () => {
      const settings = await loadCongregationSettings();
      setMeetingDate(nextWeekdayDate(settings.weekendDay));
    })();
  }, []);

  useEffect(() => {
    loadData(meetingDate);
  }, [loadData, meetingDate, revision]);

  const handleSave = async (): Promise<boolean> => {
    if (!meeting) return false;
    setSaving(true);
    setStatus(null);
    try {
      const saved = await saveWeekendMeeting(meeting);
      setMeeting(saved);
      bumpRevision();
      setStatus('Weekend schedule saved locally.');
      return true;
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleFetchWol = async () => {
    if (!meeting) return;
    setFetchingWol(true);
    setStatus(null);
    try {
      const parsed = await fetchWolWeekendProgram(meetingDate);
      setMeeting({
        ...meeting,
        wtStudyTitle: parsed.wtStudyTitle,
        middleSong: parsed.middleSong,
        closingSong: parsed.closingSong,
      });
      setStatus('Imported Watchtower Study & songs from WOL. Tap Save to keep it.');
    } catch (err) {
      Alert.alert(
        'WOL Import Failed',
        err instanceof Error ? err.message : 'Could not fetch WOL Weekend program.',
      );
    } finally {
      setFetchingWol(false);
    }
  };

  if (!meeting) {
    return (
      <AppScreen>
        <Text style={{ color: palette.textMuted }}>Loading...</Text>
      </AppScreen>
    );
  }

  const nameOf = (id: string | null) =>
    id ? publisherById.get(id)?.displayName ?? 'Unknown' : 'Not assigned';

  const pickRow = (field: PickerField, label: string, pubId: string | null) => (
    <Pressable
      key={field}
      onPress={() => setActiveField(field)}
      style={[styles.pickRow, { borderColor: palette.divider }]}
    >
      <Text style={[styles.pickLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.pickValue, { color: palette.text }]}>{nameOf(pubId)}</Text>
    </Pressable>
  );

  return (
    <AppScreen>
      <Text style={[styles.title, { color: palette.text }]}>Weekend Scheduler</Text>

      <WeekNavigationCard
        meetingDate={meetingDate}
        specialEvent={meeting.specialEvent}
        onPrevWeek={() => setMeetingDate(addDays(meetingDate, -7))}
        onNextWeek={() => setMeetingDate(addDays(meetingDate, 7))}
        onChangeSpecialEvent={(specialEvent) => setMeeting({ ...meeting, specialEvent })}
      />

      <AppButton
        label="Extract Weekend Program from WOL"
        variant="secondary"
        icon={<Download size={16} color={palette.text} strokeWidth={2} />}
        onPress={handleFetchWol}
        loading={fetchingWol}
      />

      {meeting.specialEvent === 'assembly' ? (
        <AppCard>
          <Text style={[styles.heading, { color: palette.text }]}>
            Assembly / Convention Weekend — No Local Program
          </Text>
        </AppCard>
      ) : (
        <>
          <AppCard>
            <Text style={[styles.heading, { color: palette.accent }]}>
              Opening & Chairman
            </Text>
            {pickRow('chairman', 'Chairman', meeting.chairmanPublisherId)}
            <AppInput
              label="Opening Song"
              value={meeting.openingSong}
              onChangeText={(openingSong) => setMeeting({ ...meeting, openingSong })}
              keyboardType="number-pad"
            />
            {pickRow('openingPrayer', 'Opening Prayer', meeting.openingPrayerPublisherId)}
          </AppCard>

          <WeekendPublicTalkCard
            meeting={meeting}
            speakerMode={speakerMode}
            localSpeakerName={nameOf(meeting.speakerPublisherId)}
            onChangeSpeakerMode={(next) => {
              setSpeakerMode(next);
              if (next === 'local') {
                setMeeting({
                  ...meeting,
                  visitingSpeakerName: null,
                  visitingCongregation: null,
                });
              } else {
                setMeeting({ ...meeting, speakerPublisherId: null });
              }
            }}
            onChangeMeeting={setMeeting}
            onPickLocalSpeaker={() => setActiveField('speaker')}
          />

          <WeekendWatchtowerCard
            meeting={meeting}
            conductorName={nameOf(meeting.wtConductorPublisherId)}
            readerName={nameOf(meeting.wtReaderPublisherId)}
            closingPrayerName={nameOf(meeting.closingPrayerPublisherId)}
            onChangeMeeting={setMeeting}
            onPickConductor={() => setActiveField('wtConductor')}
            onPickReader={() => setActiveField('wtReader')}
            onPickClosingPrayer={() => setActiveField('closingPrayer')}
          />
        </>
      )}

      <View style={styles.actions}>
        <AppButton label="Save Weekend Schedule" onPress={handleSave} loading={saving} />
        <AppButton
          label="Preview & Share (PNG / PDF)"
          variant="secondary"
          onPress={async () => {
            const ok = await handleSave();
            if (ok) {
              router.push({ pathname: '/preview/weekend', params: { meetingDate } });
            }
          }}
        />
      </View>

      {status ? <Text style={[styles.status, { color: palette.success }]}>{status}</Text> : null}

      <StagePublisherPickerModal
        visible={activeField !== null}
        title="Select Weekend Publisher"
        meetingDate={meetingDate}
        currentSource="weekend"
        roleKey={activeField ? FIELD_ROLE[activeField] : 'weekend-prayer'}
        selectedPublisherId={
          activeField === 'chairman' ? meeting.chairmanPublisherId
            : activeField === 'openingPrayer' ? meeting.openingPrayerPublisherId
              : activeField === 'speaker' ? meeting.speakerPublisherId
                : activeField === 'wtConductor' ? meeting.wtConductorPublisherId
                  : activeField === 'wtReader' ? meeting.wtReaderPublisherId
                    : meeting.closingPrayerPublisherId
        }
        publishers={publishers}
        lastAssignedById={lastAssigned}
        otherDayRefs={techRefs}
        onSelect={(pubId) => {
          if (activeField === 'chairman') setMeeting({ ...meeting, chairmanPublisherId: pubId });
          if (activeField === 'openingPrayer') setMeeting({ ...meeting, openingPrayerPublisherId: pubId });
          if (activeField === 'speaker') setMeeting({ ...meeting, speakerPublisherId: pubId, visitingSpeakerName: null, visitingCongregation: null });
          if (activeField === 'wtConductor') setMeeting({ ...meeting, wtConductorPublisherId: pubId });
          if (activeField === 'wtReader') setMeeting({ ...meeting, wtReaderPublisherId: pubId });
          if (activeField === 'closingPrayer') setMeeting({ ...meeting, closingPrayerPublisherId: pubId });
          setActiveField(null);
        }}
        onClose={() => setActiveField(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, paddingTop: 4 },
  heading: { fontSize: 15, fontWeight: '700' },
  pickRow: {
    minHeight: 50,
    borderBottomWidth: 1,
    paddingVertical: SPACING.xs,
    justifyContent: 'center',
    gap: 2,
  },
  pickLabel: { fontSize: 12 },
  pickValue: { fontSize: 15, fontWeight: '600' },
  actions: { gap: SPACING.sm },
  status: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
