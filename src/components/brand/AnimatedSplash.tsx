import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { ArrowRight } from 'lucide-react-native';
import { PILL_SHADOW, RADII } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const LENGTHS = {
  frame: 196, tick: 14, header: 56, bar1: 36, bar2: 28, bar3: 20, badge: 84, check: 18,
} as const;

export interface AnimatedSplashProps {
  readonly isNewUser: boolean;
  readonly onFinish: () => void;
}

function dashProps(progress: Animated.Value, length: number) {
  return {
    strokeDasharray: length,
    strokeDashoffset: progress.interpolate({ inputRange: [0, 1], outputRange: [length, 0] }),
    strokeOpacity: progress.interpolate({ inputRange: [0, 0.02, 1], outputRange: [0, 1, 1] }),
  };
}

const timing = (
  value: Animated.Value,
  toValue: number,
  duration: number,
  easing: (t: number) => number,
) => Animated.timing(value, { toValue, duration, easing, useNativeDriver: false });

const fadeSlide = (
  opacity: Animated.Value,
  translateY: Animated.Value,
  toOpacity: number,
  toY: number,
  duration: number,
  easing: (t: number) => number,
) => Animated.parallel([timing(opacity, toOpacity, duration, easing), timing(translateY, toY, duration, easing)]);

export function AnimatedSplash({ isNewUser, onFinish }: AnimatedSplashProps) {
  const { palette } = useAppTheme();
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [ctaReady, setCtaReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const exitingRef = useRef(false);
  const mountedRef = useRef(true);
  const exitAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const anim = useRef({
    frame: new Animated.Value(0),
    ticks: new Animated.Value(0),
    header: new Animated.Value(0),
    bar1: new Animated.Value(0),
    bar2: new Animated.Value(0),
    bar3: new Animated.Value(0),
    badge: new Animated.Value(0),
    check: new Animated.Value(0),
    scale: new Animated.Value(0.96),
    logoOpacity: new Animated.Value(1),
    titleOpacity: new Animated.Value(0),
    titleY: new Animated.Value(14),
    taglineOpacity: new Animated.Value(0),
    taglineY: new Animated.Value(14),
    ctaOpacity: new Animated.Value(0),
    ctaY: new Animated.Value(18),
    overlayOpacity: new Animated.Value(1),
  }).current;

  useEffect(() => {
    mountedRef.current = true;
    const drawEase = Easing.out(Easing.cubic);
    const enterEase = Easing.out(Easing.cubic);
    const fadeEase = Easing.in(Easing.quad);

    const logoDraw = Animated.sequence([
      // 1. Outer frame draws around its perimeter
      timing(anim.frame, 1, 440, drawEase),
      // 2. Top binding ticks & header divider draw in
      Animated.parallel([timing(anim.ticks, 1, 220, drawEase), timing(anim.header, 1, 250, drawEase)]),
      // 3. Three schedule bars draw left-to-right sequentially
      Animated.stagger(90, [
        timing(anim.bar1, 1, 210, drawEase),
        timing(anim.bar2, 1, 195, drawEase),
        timing(anim.bar3, 1, 180, drawEase),
      ]),
      // 4. Precision checkmark badge draws in with a crisp settle
      Animated.parallel([
        timing(anim.badge, 1, 250, drawEase),
        Animated.sequence([Animated.delay(110), timing(anim.check, 1, 230, drawEase)]),
        timing(anim.scale, 1, 310, Easing.out(Easing.back(1.2))),
      ]),
    ]);

    const titleEnter = fadeSlide(anim.titleOpacity, anim.titleY, 1, 0, 300, enterEase);
    const taglineEnter = fadeSlide(anim.taglineOpacity, anim.taglineY, 1, 0, 280, enterEase);
    const ctaEnter = fadeSlide(anim.ctaOpacity, anim.ctaY, 1, 0, 320, enterEase);

    const sequence = isNewUser
      ? Animated.sequence([logoDraw, Animated.stagger(110, [titleEnter, taglineEnter, ctaEnter])])
      : Animated.sequence([
          logoDraw,
          Animated.stagger(90, [titleEnter, taglineEnter]),
          Animated.delay(320),
          timing(anim.overlayOpacity, 0, 280, fadeEase),
        ]);

    sequence.start(({ finished }) => {
      if (!mountedRef.current || !finished) return;
      if (isNewUser) {
        setCtaReady(true);
      } else {
        onFinishRef.current();
      }
    });

    return () => {
      mountedRef.current = false;
      sequence.stop();
      exitAnimRef.current?.stop();
    };
  }, [anim, isNewUser]);

  const handleContinue = useCallback(() => {
    if (!ctaReady || exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);

    const exitEase = Easing.in(Easing.cubic);
    const exitSequence = Animated.sequence([
      Animated.stagger(65, [
        fadeSlide(anim.ctaOpacity, anim.ctaY, 0, 16, 180, exitEase),
        fadeSlide(anim.taglineOpacity, anim.taglineY, 0, -10, 180, exitEase),
        fadeSlide(anim.titleOpacity, anim.titleY, 0, -12, 190, exitEase),
      ]),
      Animated.parallel([
        timing(anim.logoOpacity, 0, 220, exitEase),
        timing(anim.overlayOpacity, 0, 260, Easing.in(Easing.quad)),
      ]),
    ]);

    exitAnimRef.current = exitSequence;
    exitSequence.start(({ finished }) => {
      if (mountedRef.current && finished) {
        onFinishRef.current();
      }
    });
  }, [anim, ctaReady]);

  const strokeColor = palette.accent;
  const surfaceColor = palette.bg;

  return (
    <Animated.View
      style={[styles.overlay, { backgroundColor: surfaceColor, opacity: anim.overlayOpacity }]}
      pointerEvents="auto"
    >
      <View style={styles.center}>
        <Animated.View style={{ opacity: anim.logoOpacity, transform: [{ scale: anim.scale }] }}>
          <Svg
            width={92}
            height={92}
            viewBox="0 0 80 80"
            fill="none"
            accessibilityRole="image"
            accessibilityLabel="Meeting Assignments"
          >
            <AnimatedRect
              x={10} y={14} width={54} height={52} rx={11} ry={11}
              stroke={strokeColor} strokeWidth={3.5}
              {...dashProps(anim.frame, LENGTHS.frame)}
            />
            <AnimatedLine
              x1={25} y1={8} x2={25} y2={20}
              stroke={strokeColor} strokeWidth={3.5} strokeLinecap="round"
              {...dashProps(anim.ticks, LENGTHS.tick)}
            />
            <AnimatedLine
              x1={49} y1={8} x2={49} y2={20}
              stroke={strokeColor} strokeWidth={3.5} strokeLinecap="round"
              {...dashProps(anim.ticks, LENGTHS.tick)}
            />
            <AnimatedLine
              x1={10} y1={29} x2={64} y2={29}
              stroke={strokeColor} strokeWidth={3}
              {...dashProps(anim.header, LENGTHS.header)}
            />
            <AnimatedLine
              x1={20} y1={38} x2={54} y2={38}
              stroke={strokeColor} strokeWidth={3.2} strokeLinecap="round"
              {...dashProps(anim.bar1, LENGTHS.bar1)}
            />
            <AnimatedLine
              x1={20} y1={47} x2={46} y2={47}
              stroke={strokeColor} strokeWidth={3.2} strokeLinecap="round"
              {...dashProps(anim.bar2, LENGTHS.bar2)}
            />
            <AnimatedLine
              x1={20} y1={56} x2={38} y2={56}
              stroke={strokeColor} strokeWidth={3.2} strokeLinecap="round"
              {...dashProps(anim.bar3, LENGTHS.bar3)}
            />
            <AnimatedCircle
              cx={58} cy={58} r={13}
              fill={surfaceColor} fillOpacity={anim.badge}
              stroke={strokeColor} strokeWidth={3.5}
              {...dashProps(anim.badge, LENGTHS.badge)}
            />
            <AnimatedPath
              d="M52.5 58.2 L56.3 62 L63.8 54.5"
              stroke={strokeColor} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"
              {...dashProps(anim.check, LENGTHS.check)}
            />
          </Svg>
        </Animated.View>

        <View style={styles.wordmarkBlock}>
          <Animated.Text
            style={[
              styles.title,
              { color: palette.text, opacity: anim.titleOpacity, transform: [{ translateY: anim.titleY }] },
            ]}
          >
            Meeting Assignments
          </Animated.Text>
          <Animated.Text
            style={[
              styles.subtitle,
              { color: palette.textMuted, opacity: anim.taglineOpacity, transform: [{ translateY: anim.taglineY }] },
            ]}
          >
            Local Schedule Studio
          </Animated.Text>
        </View>

        {isNewUser ? (
          <Animated.View
            style={[styles.ctaWrap, { opacity: anim.ctaOpacity, transform: [{ translateY: anim.ctaY }] }]}
          >
            <Pressable
              onPress={handleContinue}
              disabled={!ctaReady || exiting}
              accessibilityRole="button"
              accessibilityLabel="Tap to Continue"
              style={({ pressed }) => [
                styles.ctaPill,
                PILL_SHADOW,
                {
                  backgroundColor: palette.accent,
                  opacity: pressed && ctaReady && !exiting ? 0.85 : 1,
                  transform: [{ scale: pressed && ctaReady && !exiting ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={[styles.ctaLabel, { color: palette.onAccent }]}>Tap to Continue</Text>
              <ArrowRight size={17} color={palette.onAccent} strokeWidth={2.2} />
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, right: 0, bottom: 0, left: 0,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center', gap: 18 },
  wordmarkBlock: { alignItems: 'center', gap: 6 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, fontWeight: '500', letterSpacing: 0.3 },
  ctaWrap: { marginTop: 14 },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: RADII.pill,
  },
  ctaLabel: { fontSize: 15, fontWeight: '600', letterSpacing: -0.1 },
});
