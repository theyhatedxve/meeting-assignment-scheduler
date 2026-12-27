import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, FileText } from 'lucide-react-native';
import { AnimatedSection } from '../../components/common/AnimatedSection';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { CoVisitCard } from '../../components/common/CoVisitCard';
import { LocalClockPill } from '../../components/common/LocalClockPill';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import {
  MidweekHeaderCard,
  type MidweekHeaderPickerField,
} from '../../components/midweek/MidweekHeaderCard';
import { MidweekHeroCard } from '../../components/midweek/MidweekHeroCard';
import { MidweekModals } from '../../components/midweek/MidweekModals';
import { MidweekSectionCard } from '../../components/midweek/MidweekSectionCard';
import { getLanguageLabel, getMidweekSectionLabel } from '../../constants/meetingStrings';
import { RADII, SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import {
  listMidweekLastAssignedDates,
  listTechnicalAssignmentsOnDate,
  loadMidweekMeetingByWeek,
  saveMidweekMeeting,
} from '../../data/repositories/midweekScheduleRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import {
  applyMidweekSpecialEvent,
  parseCoVisitDetails,
  updateMidweekCoVisitDetails,
} from '../../domain/common/coVisit';
import { addDays, todayCalendarDate } from '../../domain/common/dates';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import type { WolLanguage } from '../../domain/imports/wolParser';
import {
  createEmptyMidweekMeeting,
  createNewMidweekPart,
  mondayOfWeek,
  SPECIAL_EVENT_OPTIONS,
  type MidweekHall,
  type MidweekMeeting,
  type MidweekSection,
} from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import { importMidweekPdfWorkbook } from '../../services/pdfWorkbookService';
import { importWholeWolMidweekWorkbook } from '../../services/wolImportService';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

type KhmsTab = 'overview' | 'treasures' | 'ministry' | 'living';

const KHMS_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'treasures', label: 'Treasures' },
  { key: 'ministry', label: 'Ministry' },
  { key: 'living', label: 'Living' },
] as const;

export default function MidweekScreen() {
  const { palette } = useAppTheme();
  const { revision, bumpRevision } = useAppRefresh();
  const router = useRouter();

  const [weekStart, setWeekStart] = useState<string>(() => mondayOfWeek(todayCalendarDate()));
  const [activeTab, setActiveTab] = useState<KhmsTab>('overview');
  const [enableAux, setEnableAux] = useState(false);
  const [programLanguage, setProgramLanguage] = useState<WolLanguage>('en');
  const [hall, setHall] = useState<MidweekHall>('main');
  const [meeting, setMeeting] = useState<MidweekMeeting | null>(null);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [lastAssigned, setLastAssigned] = useState<Map<string, string>>(new Map());
  const [techRefs, setTechRefs] = useState<DatedAssignmentRef[]>([]);
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const [partPickRole, setPartPickRole] = useState<'primary' | 'assistant' | null>(null);
  const [headerPickField, setHeaderPickField] = useState<MidweekHeaderPickerField | null>(null);
  const [saving, setSaving] = useState(false);
  const [fetchingWol, setFetchingWol] = useState(false);
  const [importingPdf, setImportingPdf] = useState(false);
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
    setProgramLanguage(settings.programLanguage);
    if (!settings.enableAuxClass) setHall('main');
    const resolved =
      existing ??
      createEmptyMidweekMeeting(monday, settings.midweekDay, settings.enableAuxClass, settings.programLanguage);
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

  const handleFetchWol = async () => {
    if (!meeting) return;
    setFetchingWol(true);
    setStatus(null);
    try {
      const settings = await loadCongregationSettings();
      const res = await importWholeWolMidweekWorkbook(meeting.meetingDate, settings.midweekDay, enableAux, programLanguage);
      bumpRevision();
      await loadWeek(weekStart);
      setStatus(`Imported ${res.savedWeeks} week${res.savedWeeks === 1 ? '' : 's'} from WOL workbook.`);
    } catch (err) {
      Alert.alert('WOL Import Failed', err instanceof Error ? err.message : 'Could not fetch WOL workbook.');
    } finally {
      setFetchingWol(false);
    }
  };

  const handleImportPdf = async () => {
    setImportingPdf(true);
    setStatus(null);
    try {
      const settings = await loadCongregationSettings();
      const res = await importMidweekPdfWorkbook(settings.midweekDay, enableAux, programLanguage);
      if (res.cancelled) return;
      bumpRevision();
      if (res.firstWeekStart) setWeekStart(res.firstWeekStart);
      else await loadWeek(weekStart);
      setStatus(`Imported ${res.savedWeeks} week${res.savedWeeks === 1 ? '' : 's'} from PDF workbook.`);
    } catch (err) {
      Alert.alert('PDF Import Failed', err instanceof Error ? err.message : 'Could not import PDF workbook.');
    } finally {
      setImportingPdf(false);
    }
  };

  const handleCycleEvent = () => {
    if (!meeting) return;
    const idx = SPECIAL_EVENT_OPTIONS.findIndex((o) => o.key === meeting.specialEvent);
    const next = SPECIAL_EVENT_OPTIONS[(idx + 1) % SPECIAL_EVENT_OPTIONS.length]!.key;
    setMeeting(applyMidweekSpecialEvent(meeting, next, programLanguage));
  };

  const handleAddPart = (section: MidweekSection) => {
    if (!meeting) return;
    const newPart = createNewMidweekPart(section, hall, meeting.parts.length + 1);
    setMeeting({ ...meeting, parts: [...meeting.parts, newPart] });
    setEditingPartId(newPart.id);
  };

  const editingPart = useMemo(() => meeting?.parts.find((p) => p.id === editingPartId) ?? null, [meeting, editingPartId]);
  if (!meeting) return <AppScreen><Text style={{ color: palette.textMuted }}>Loading...</Text></AppScreen>;
  const assignedParts = meeting.parts.filter((p) => p.primaryPublisherId !== null).length;
  const visibleParts = (section: MidweekSection) => meeting.parts.filter((p) => p.section === section && (section === 'living' || p.hall === hall));

  return (
    <AppScreen>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.text }]}>Midweek</Text>
          <LocalClockPill />
        </View>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          KHMS schedule editor • {getLanguageLabel(programLanguage)}
        </Text>
      </View>

      <MidweekHeroCard
        meetingDate={meeting.meetingDate}
        bibleReading={meeting.weeklyBibleReading}
        specialEvent={meeting.specialEvent}
        assignedCount={assignedParts}
        totalCount={meeting.parts.length}
        fetchingWol={fetchingWol}
        importingPdf={importingPdf}
        showHallToggle={enableAux}
        hall={hall}
        onPrevWeek={() => setWeekStart(addDays(weekStart, -7))}
        onNextWeek={() => setWeekStart(addDays(weekStart, 7))}
        onFetchWol={handleFetchWol}
        onImportPdf={handleImportPdf}
        onCycleSpecialEvent={handleCycleEvent}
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
          {meeting.specialEvent === 'co-visit' ? (
            <CoVisitCard
              mode="midweek"
              details={parseCoVisitDetails(meeting.notes)}
              onChangeDetails={(details) =>
                setMeeting(
                  updateMidweekCoVisitDetails(meeting, details, programLanguage),
                )
              }
            />
          ) : null}

          <SegmentedControl
            options={KHMS_TABS}
            value={activeTab}
            onChange={setActiveTab}
          />

          <AnimatedSection key={activeTab} distance={8} duration={190}>
            {activeTab === 'overview' ? (
              <MidweekHeaderCard
                meeting={meeting}
                enableAux={enableAux}
                publisherById={publisherById}
                onChangeMeeting={setMeeting}
                onPickField={setHeaderPickField}
              />
            ) : (
              <MidweekSectionCard
                section={activeTab}
                sectionLabel={getMidweekSectionLabel(activeTab, programLanguage)}
                parts={visibleParts(activeTab)}
                publisherById={publisherById}
                onPressPart={(p) => setEditingPartId(p.id)}
                onAddPart={handleAddPart}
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
        <AppButton label="Save Week" icon={<Check size={17} color={palette.onAccent} strokeWidth={2.2} />} onPress={handleSave} loading={saving} style={styles.saveBtn} />
        <AppButton
          label="S-140 / S-89"
          variant="secondary"
          icon={<FileText size={16} color={palette.text} strokeWidth={2} />}
          onPress={async () => { if (await handleSave()) router.push({ pathname: '/preview/midweek', params: { weekStart } }); }}
          style={styles.exportBtn}
        />
      </View>

      <MidweekModals
        meeting={meeting}
        editingPart={editingPart}
        partPickRole={partPickRole}
        headerPickField={headerPickField}
        publishers={publishers}
        publisherById={publisherById}
        lastAssigned={lastAssigned}
        techRefs={techRefs}
        onChangeMeeting={setMeeting}
        onSetPartPickRole={setPartPickRole}
        onClosePartEditor={() => setEditingPartId(null)}
        onClosePicker={() => {
          setHeaderPickField(null);
          setPartPickRole(null);
        }}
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
  toast: { borderRadius: RADII.control, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2, alignItems: 'center' },
  toastText: { fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: SPACING.sm },
  saveBtn: { flex: 1.3 },
  exportBtn: { flex: 1 },
});
