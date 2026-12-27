import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Share2 } from 'lucide-react-native';
import { AnimatedSection } from '../../components/common/AnimatedSection';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { CoVisitCard } from '../../components/common/CoVisitCard';
import { LocalClockPill } from '../../components/common/LocalClockPill';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { StagePublisherPickerModal } from '../../components/common/StagePublisherPickerModal';
import { WeekendHeroCard } from '../../components/weekend/WeekendHeroCard';
import { WeekendOverviewCard } from '../../components/weekend/WeekendOverviewCard';
import { WeekendPublicTalkCard } from '../../components/weekend/WeekendPublicTalkCard';
import { WeekendWatchtowerCard } from '../../components/weekend/WeekendWatchtowerCard';
import { getLanguageLabel } from '../../constants/meetingStrings';
import { RADII, SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import { listTechnicalAssignmentsOnDate } from '../../data/repositories/midweekScheduleRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import { listWeekendLastAssignedDates, loadWeekendMeeting, saveWeekendMeeting } from '../../data/repositories/weekendScheduleRepo';
import {
  applyWeekendSpecialEvent,
  parseCoVisitDetails,
  updateWeekendCoVisitDetails,
} from '../../domain/common/coVisit';
import { addDays, nextWeekdayDate } from '../../domain/common/dates';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import type { WolLanguage } from '../../domain/imports/wolParser';
import { SPECIAL_EVENT_OPTIONS } from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import type { StageRoleKey } from '../../domain/roles/roleEligibility';
import { createEmptyWeekendMeeting, type WeekendMeeting } from '../../domain/weekend/types';
import { importWeekendPdfWorkbook } from '../../services/pdfWorkbookService';
import { importWolWeekendBatch } from '../../services/wolImportService';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

type WeekendTab = 'overview' | 'talk' | 'watchtower';
type PickerField = 'chairman' | 'openingPrayer' | 'speaker' | 'wtConductor' | 'wtReader' | 'closingPrayer';

const WEEKEND_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'talk', label: 'Public Talk' },
  { key: 'watchtower', label: 'Watchtower' },
] as const;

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
  const [activeTab, setActiveTab] = useState<WeekendTab>('overview');
  const [programLanguage, setProgramLanguage] = useState<WolLanguage>('en');
  const [meeting, setMeeting] = useState<WeekendMeeting | null>(null);
  const [speakerMode, setSpeakerMode] = useState<'local' | 'visiting'>('local');
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [lastAssigned, setLastAssigned] = useState<Map<string, string>>(new Map());
  const [techRefs, setTechRefs] = useState<DatedAssignmentRef[]>([]);
  const [activeField, setActiveField] = useState<PickerField | null>(null);
  const [saving, setSaving] = useState(false);
  const [fetchingWol, setFetchingWol] = useState(false);
  const [importingPdf, setImportingPdf] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const publisherById = useMemo(() => new Map(publishers.map((p) => [p.id, p])), [publishers]);

  const loadData = useCallback(async (date: string) => {
    const [settings, pubs, existing, lastMap, refs] = await Promise.all([
      loadCongregationSettings(),
      listPublishersByScope('weekend', true),
      loadWeekendMeeting(date),
      listWeekendLastAssignedDates(),
      listTechnicalAssignmentsOnDate(date),
    ]);
    setProgramLanguage(settings.programLanguage);
    const resolved = existing ?? createEmptyWeekendMeeting(date);
    setPublishers(pubs);
    setLastAssigned(lastMap);
    setTechRefs(refs);
    setMeeting(resolved);
    setSpeakerMode(resolved.visitingSpeakerName ? 'visiting' : 'local');
  }, []);

  useEffect(() => { loadCongregationSettings().then((s) => setMeetingDate(nextWeekdayDate(s.weekendDay))); }, []);
  useEffect(() => { loadData(meetingDate); }, [loadData, meetingDate, revision]);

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
      const res = await importWolWeekendBatch(meetingDate, programLanguage, 5);
      bumpRevision();
      await loadData(meetingDate);
      setStatus(`Imported ${res.savedWeeks} weekend program${res.savedWeeks === 1 ? '' : 's'} from WOL.`);
    } catch (err) {
      Alert.alert('WOL Import Failed', err instanceof Error ? err.message : 'Could not fetch WOL Weekend program.');
    } finally {
      setFetchingWol(false);
    }
  };

  const handleImportPdf = async () => {
    setImportingPdf(true);
    setStatus(null);
    try {
      const settings = await loadCongregationSettings();
      const res = await importWeekendPdfWorkbook(settings.weekendDay);
      if (res.cancelled) return;
      bumpRevision();
      if (res.firstWeekendDate) setMeetingDate(res.firstWeekendDate);
      else await loadData(meetingDate);
      setStatus(`Imported ${res.savedWeeks} Watchtower stud${res.savedWeeks === 1 ? 'y' : 'ies'} from PDF.`);
    } catch (err) {
      Alert.alert('PDF Import Failed', err instanceof Error ? err.message : 'Could not import Watchtower PDF.');
    } finally {
      setImportingPdf(false);
    }
  };

  const handleCycleEvent = () => {
    if (!meeting) return;
    const idx = SPECIAL_EVENT_OPTIONS.findIndex((o) => o.key === meeting.specialEvent);
    const next = SPECIAL_EVENT_OPTIONS[(idx + 1) % SPECIAL_EVENT_OPTIONS.length]!.key;
    const updated = applyWeekendSpecialEvent(meeting, next);
    setMeeting(updated);
    if (next === 'co-visit') {
      setSpeakerMode('visiting');
    }
  };

  if (!meeting) return <AppScreen><Text style={{ color: palette.textMuted }}>Loading...</Text></AppScreen>;

  const assignedRoles = [
    meeting.chairmanPublisherId, meeting.openingPrayerPublisherId,
    meeting.speakerPublisherId || meeting.visitingSpeakerName?.trim(),
    meeting.wtConductorPublisherId, meeting.wtReaderPublisherId, meeting.closingPrayerPublisherId,
  ].filter(Boolean).length;

  const nameOf = (id: string | null) => (id ? publisherById.get(id)?.displayName ?? 'Unknown' : 'Tap to assign');
  const selectedId = activeField ? {
    chairman: meeting.chairmanPublisherId, openingPrayer: meeting.openingPrayerPublisherId,
    speaker: meeting.speakerPublisherId, wtConductor: meeting.wtConductorPublisherId,
    wtReader: meeting.wtReaderPublisherId, closingPrayer: meeting.closingPrayerPublisherId,
  }[activeField] : null;

  const handleSelectPublisher = (pubId: string | null) => {
    if (activeField === 'chairman') {
      setMeeting({
        ...meeting,
        chairmanPublisherId: pubId,
        openingPrayerPublisherId: pubId,
      });
    }
    if (activeField === 'speaker') setMeeting({ ...meeting, speakerPublisherId: pubId, visitingSpeakerName: null, visitingCongregation: null });
    if (activeField === 'wtConductor') setMeeting({ ...meeting, wtConductorPublisherId: pubId });
    if (activeField === 'wtReader') setMeeting({ ...meeting, wtReaderPublisherId: pubId });
    if (activeField === 'closingPrayer') setMeeting({ ...meeting, closingPrayerPublisherId: pubId });
    setActiveField(null);
  };

  return (
    <AppScreen>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.text }]}>Weekend</Text>
          <LocalClockPill />
        </View>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>Public Talk & Watchtower • {getLanguageLabel(programLanguage)}</Text>
      </View>

      <WeekendHeroCard
        meetingDate={meetingDate}
        wtStudyTitle={meeting.wtStudyTitle}
        specialEvent={meeting.specialEvent}
        assignedCount={assignedRoles}
        totalCount={6}
        fetchingWol={fetchingWol}
        importingPdf={importingPdf}
        onPrevWeek={() => setMeetingDate(addDays(meetingDate, -7))}
        onNextWeek={() => setMeetingDate(addDays(meetingDate, 7))}
        onFetchWol={handleFetchWol}
        onImportPdf={handleImportPdf}
        onCycleSpecialEvent={handleCycleEvent}
      />

      {meeting.specialEvent === 'assembly' ? (
        <AppCard>
          <Text style={[styles.heading, { color: palette.text }]}>Assembly / Convention Weekend — No Local Program</Text>
        </AppCard>
      ) : (
        <>
          {meeting.specialEvent === 'co-visit' ? (
            <CoVisitCard
              mode="weekend"
              details={parseCoVisitDetails(meeting.notes)}
              onChangeDetails={(details) => {
                setSpeakerMode('visiting');
                setMeeting(updateWeekendCoVisitDetails(meeting, details));
              }}
            />
          ) : null}

          <SegmentedControl options={WEEKEND_TABS} value={activeTab} onChange={setActiveTab} />

          <AnimatedSection key={activeTab} distance={8} duration={190}>
          {activeTab === 'overview' ? (
            <WeekendOverviewCard
              meeting={meeting}
              chairmanName={nameOf(meeting.chairmanPublisherId)}
              openingPrayerName={
                meeting.chairmanPublisherId
                  ? nameOf(meeting.chairmanPublisherId)
                  : 'Same as Chairman'
              }
              onChangeMeeting={setMeeting}
              onPickChairman={() => setActiveField('chairman')}
              onPickOpeningPrayer={() => setActiveField('chairman')}
            />
          ) : activeTab === 'talk' ? (
            <WeekendPublicTalkCard
              meeting={meeting}
              speakerMode={speakerMode}
              localSpeakerName={nameOf(meeting.speakerPublisherId)}
              onChangeSpeakerMode={(next) => {
                setSpeakerMode(next);
                setMeeting(next === 'local'
                  ? { ...meeting, visitingSpeakerName: null, visitingCongregation: null }
                  : { ...meeting, speakerPublisherId: null });
              }}
              onChangeMeeting={setMeeting}
              onPickLocalSpeaker={() => setActiveField('speaker')}
            />
          ) : (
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
          )}
          </AnimatedSection>
        </>
      )}

      {status ? (
        <View style={[styles.toast, { backgroundColor: palette.elevated }]}>
          <Text style={[styles.toastText, { color: palette.text }]}>{status}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <AppButton label="Save Weekend" icon={<Check size={17} color={palette.onAccent} strokeWidth={2.2} />} onPress={handleSave} loading={saving} style={styles.saveBtn} />
        <AppButton
          label="Share"
          variant="secondary"
          icon={<Share2 size={16} color={palette.text} strokeWidth={2} />}
          onPress={async () => { if (await handleSave()) router.push({ pathname: '/preview/weekend', params: { meetingDate } }); }}
          style={styles.shareBtn}
        />
      </View>

      <StagePublisherPickerModal
        visible={activeField !== null}
        title="Select Weekend Publisher"
        meetingDate={meetingDate}
        currentSource="weekend"
        roleKey={activeField ? FIELD_ROLE[activeField] : 'weekend-prayer'}
        selectedPublisherId={selectedId}
        publishers={publishers}
        lastAssignedById={lastAssigned}
        otherDayRefs={techRefs}
        onSelect={handleSelectPublisher}
        onClose={() => setActiveField(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: 3, paddingTop: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, flexWrap: 'wrap' },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 13 },
  heading: { fontSize: 16, fontWeight: '600' },
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  list: { marginHorizontal: -SPACING.sm },
  pickRow: { minHeight: 56, paddingHorizontal: SPACING.sm, paddingVertical: SPACING.sm, borderRadius: RADII.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  pickText: { flex: 1, gap: 2 },
  pickLabel: { fontSize: 12, fontWeight: '500' },
  pickValue: { fontSize: 15 },
  toast: { borderRadius: RADII.control, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2, alignItems: 'center' },
  toastText: { fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: SPACING.sm },
  saveBtn: { flex: 1.3 },
  shareBtn: { flex: 1 },
});
