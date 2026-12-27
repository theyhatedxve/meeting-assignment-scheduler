import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { loadCongregationSettings } from '../data/repositories/congregationRepo';

export default function IndexRedirect() {
  const [target, setTarget] = useState<'/onboarding' | '/(tabs)/technical' | null>(null);

  useEffect(() => {
    let active = true;
    loadCongregationSettings()
      .then((settings) => {
        if (active) {
          setTarget(settings.onboardingCompleted ? '/(tabs)/technical' : '/onboarding');
        }
      })
      .catch(() => {
        if (active) {
          setTarget('/(tabs)/technical');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!target) {
    return null;
  }

  return <Redirect href={target} />;
}
