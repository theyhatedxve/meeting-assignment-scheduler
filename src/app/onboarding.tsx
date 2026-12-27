import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AnimatedSection } from '../components/common/AnimatedSection';
import { AppButton } from '../components/common/AppButton';
import { AppScreen } from '../components/common/AppScreen';
import { OnboardingGuideStep } from '../components/onboarding/OnboardingGuideStep';
import { OnboardingIntroStep } from '../components/onboarding/OnboardingIntroStep';
import { OnboardingSetupStep } from '../components/onboarding/OnboardingSetupStep';
import { RADII, SPACING } from '../constants/theme';
import {
  loadCongregationSettings,
  saveCongregationSettings,
} from '../data/repositories/congregationRepo';
import type { WolLanguage } from '../domain/imports/wolParser';
import { useAppRefresh } from '../state/AppRefreshContext';
import { useAppTheme } from '../state/ThemeContext';

type OnboardingStep = 0 | 1 | 2;

const TOTAL_STEPS = 3;

export default function OnboardingScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const { bumpRevision } = useAppRefresh();

  const [step, setStep] = useState<OnboardingStep>(0);
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const [congregationName, setCongregationName] = useState('');

  const goToStep = (next: OnboardingStep) => {
    setDirection(next > step ? 'right' : 'left');
    setStep(next);
  };
  const [programLanguage, setProgramLanguage] = useState<WolLanguage>('en');
  const [midweekDay, setMidweekDay] = useState(3);
  const [weekendDay, setWeekendDay] = useState(7);
  const [enableAuxClass, setEnableAuxClass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isSetupValid = congregationName.trim().length >= 2;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const settings = await loadCongregationSettings();
        if (!active) return;
        setCongregationName(settings.congregationName);
        setProgramLanguage(settings.programLanguage);
        setMidweekDay(settings.midweekDay);
        setWeekendDay(settings.weekendDay);
        setEnableAuxClass(settings.enableAuxClass);
      } catch {
        // Keep clean defaults if initial read is unavailable.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFinish = async () => {
    if (saving) return;
    if (!isSetupValid) {
      setNameError('Please enter your congregation name to continue.');
      return;
    }
    setSaving(true);
    setNameError(null);
    setError(null);
    try {
      await saveCongregationSettings({
        congregationName,
        programLanguage,
        midweekDay,
        weekendDay,
        enableAuxClass,
        onboardingCompleted: true,
      });
      bumpRevision();
      router.replace('/(tabs)/technical');
    } catch {
      setError('Could not save your setup locally. Please try again.');
      setSaving(false);
    }
  };

  return (
    <AppScreen contentStyle={styles.screenContent}>
      <View style={styles.topBar}>
        <View style={styles.progressTrack} accessibilityRole="progressbar">
          {[0, 1, 2].map((index) => {
            const filled = index <= step;
            return (
              <View
                key={index}
                style={[
                  styles.segment,
                  {
                    backgroundColor: filled
                      ? palette.accent
                      : palette.elevated,
                  },
                ]}
              />
            );
          })}
        </View>
        <Text style={[styles.stepLabel, { color: palette.textMuted }]}>
          Step {step + 1} of {TOTAL_STEPS}
        </Text>
      </View>

      <AnimatedSection
        key={step}
        direction={direction}
        distance={22}
        duration={240}
        style={styles.body}
      >
        {step === 0 ? <OnboardingIntroStep /> : null}
        {step === 1 ? <OnboardingGuideStep /> : null}
        {step === 2 ? (
          <OnboardingSetupStep
            congregationName={congregationName}
            onChangeCongregationName={(value) => {
              setCongregationName(value);
              if (nameError && value.trim().length >= 2) setNameError(null);
            }}
            nameError={nameError}
            programLanguage={programLanguage}
            onChangeProgramLanguage={setProgramLanguage}
            midweekDay={midweekDay}
            onChangeMidweekDay={setMidweekDay}
            weekendDay={weekendDay}
            onChangeWeekendDay={setWeekendDay}
            enableAuxClass={enableAuxClass}
            onChangeEnableAuxClass={setEnableAuxClass}
          />
        ) : null}
      </AnimatedSection>

      <View style={styles.footer}>
        {error ? (
          <Text style={[styles.errorText, { color: palette.error }]}>
            {error}
          </Text>
        ) : null}

        {step === 0 ? (
          <AppButton label="Continue" onPress={() => goToStep(1)} />
        ) : null}

        {step === 1 ? (
          <View style={styles.buttonPair}>
            <AppButton
              label="Back"
              variant="secondary"
              onPress={() => goToStep(0)}
              style={styles.pairItem}
            />
            <AppButton
              label="Continue"
              onPress={() => goToStep(2)}
              style={styles.pairItem}
            />
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.buttonPair}>
            <AppButton
              label="Back"
              variant="secondary"
              disabled={saving}
              onPress={() => goToStep(1)}
              style={styles.pairItem}
            />
            <AppButton
              label="Finish Setup"
              loading={saving}
              disabled={!isSetupValid}
              onPress={handleFinish}
              style={styles.pairItem}
            />
          </View>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: SPACING.lg,
  },
  topBar: {
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: RADII.pill,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  body: {
    flex: 1,
  },
  footer: {
    gap: SPACING.sm,
    paddingTop: SPACING.md,
  },
  buttonPair: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  pairItem: {
    flex: 1,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
});
