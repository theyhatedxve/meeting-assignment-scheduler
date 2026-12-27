import React, { useCallback, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

interface AppScreenProps {
  readonly children: React.ReactNode;
  readonly scroll?: boolean;
  readonly contentStyle?: ViewStyle;
}

export function AppScreen({
  children,
  scroll = true,
  contentStyle,
}: AppScreenProps) {
  const { palette } = useAppTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      AccessibilityInfo.isReduceMotionEnabled()
        .then((reduced) => {
          if (!active) return;
          if (reduced) {
            opacity.setValue(1);
            translateY.setValue(0);
            return;
          }
          opacity.setValue(0);
          translateY.setValue(10);
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 220,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(translateY, {
              toValue: 0,
              duration: 240,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start();
        })
        .catch(() => {
          if (active) {
            opacity.setValue(1);
            translateY.setValue(0);
          }
        });

      return () => {
        active = false;
      };
    }, [opacity, translateY]),
  );

  const inner = (
    <Animated.View
      style={[
        styles.centered,
        { opacity, transform: [{ translateY }] },
        contentStyle,
      ]}
    >
      {children}
    </Animated.View>
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: palette.bg }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {inner}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.scrollContent]}>{inner}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 112,
    flexGrow: 1,
  },
  centered: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: SPACING.md,
  },
});
