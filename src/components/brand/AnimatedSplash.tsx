import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useAppTheme } from '../../state/ThemeContext';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const LENGTHS = {
  frame: 196,
  tick: 14,
  header: 56,
  bar1: 36,
  bar2: 28,
  bar3: 20,
  badge: 84,
  check: 18,
} as const;

interface AnimatedSplashProps {
  readonly onFinish: () => void;
}

function dashProps(progress: Animated.Value, length: number) {
  return {
    strokeDasharray: length,
    strokeDashoffset: progress.interpolate({
      inputRange: [0, 1],
      outputRange: [length, 0],
    }),
    strokeOpacity: progress.interpolate({
      inputRange: [0, 0.02, 1],
      outputRange: [0, 1, 1],
    }),
  };
}

export function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const { palette } = useAppTheme();
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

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
    wordmark: new Animated.Value(0),
    opacity: new Animated.Value(1),
  }).current;

  useEffect(() => {
    let active = true;
    const drawEase = Easing.out(Easing.cubic);
    const draw = (val: Animated.Value, duration: number) =>
      Animated.timing(val, {
        toValue: 1,
        duration,
        easing: drawEase,
        useNativeDriver: false,
      });

    const sequence = Animated.sequence([
      // 1. Outer frame draws around its perimeter
      draw(anim.frame, 420),
      // 2. Top binding ticks & header divider draw in
      Animated.parallel([draw(anim.ticks, 210), draw(anim.header, 240)]),
      // 3. Three schedule bars draw left-to-right sequentially
      Animated.stagger(85, [
        draw(anim.bar1, 200),
        draw(anim.bar2, 185),
        draw(anim.bar3, 170),
      ]),
      // 4. Precision checkmark badge draws in with a crisp settle
      Animated.parallel([
        draw(anim.badge, 240),
        Animated.sequence([Animated.delay(110), draw(anim.check, 220)]),
        Animated.timing(anim.scale, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: false,
        }),
      ]),
      // 5. Wordmark & subtitle fade and slide up
      draw(anim.wordmark, 320),
      Animated.delay(200),
      // 6. Smooth fade-out
      Animated.timing(anim.opacity, {
        toValue: 0,
        duration: 260,
        easing: Easing.in(Easing.quad),
        useNativeDriver: false,
      }),
    ]);

    sequence.start(({ finished }) => {
      if (active && finished) {
        onFinishRef.current();
      }
    });

    return () => {
      active = false;
      sequence.stop();
    };
  }, [anim]);

  const strokeColor = palette.accent;
  const surfaceColor = palette.bg;
  const wordmarkTranslateY = anim.wordmark.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        { backgroundColor: surfaceColor, opacity: anim.opacity },
      ]}
      pointerEvents="auto"
    >
      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: anim.scale }] }}>
          <Svg
            width={92}
            height={92}
            viewBox="0 0 80 80"
            fill="none"
            accessibilityRole="image"
            accessibilityLabel="Meeting Assignments"
          >
            <AnimatedRect
              x={10}
              y={14}
              width={54}
              height={52}
              rx={11}
              ry={11}
              stroke={strokeColor}
              strokeWidth={3.5}
              {...dashProps(anim.frame, LENGTHS.frame)}
            />
            <AnimatedLine
              x1={25}
              y1={8}
              x2={25}
              y2={20}
              stroke={strokeColor}
              strokeWidth={3.5}
              strokeLinecap="round"
              {...dashProps(anim.ticks, LENGTHS.tick)}
            />
            <AnimatedLine
              x1={49}
              y1={8}
              x2={49}
              y2={20}
              stroke={strokeColor}
              strokeWidth={3.5}
              strokeLinecap="round"
              {...dashProps(anim.ticks, LENGTHS.tick)}
            />
            <AnimatedLine
              x1={10}
              y1={29}
              x2={64}
              y2={29}
              stroke={strokeColor}
              strokeWidth={3}
              {...dashProps(anim.header, LENGTHS.header)}
            />
            <AnimatedLine
              x1={20}
              y1={38}
              x2={54}
              y2={38}
              stroke={strokeColor}
              strokeWidth={3.2}
              strokeLinecap="round"
              {...dashProps(anim.bar1, LENGTHS.bar1)}
            />
            <AnimatedLine
              x1={20}
              y1={47}
              x2={46}
              y2={47}
              stroke={strokeColor}
              strokeWidth={3.2}
              strokeLinecap="round"
              {...dashProps(anim.bar2, LENGTHS.bar2)}
            />
            <AnimatedLine
              x1={20}
              y1={56}
              x2={38}
              y2={56}
              stroke={strokeColor}
              strokeWidth={3.2}
              strokeLinecap="round"
              {...dashProps(anim.bar3, LENGTHS.bar3)}
            />
            <AnimatedCircle
              cx={58}
              cy={58}
              r={13}
              fill={surfaceColor}
              fillOpacity={anim.badge}
              stroke={strokeColor}
              strokeWidth={3.5}
              {...dashProps(anim.badge, LENGTHS.badge)}
            />
            <AnimatedPath
              d="M52.5 58.2 L56.3 62 L63.8 54.5"
              stroke={strokeColor}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              {...dashProps(anim.check, LENGTHS.check)}
            />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.wordmarkBlock,
            {
              opacity: anim.wordmark,
              transform: [{ translateY: wordmarkTranslateY }],
            },
          ]}
        >
          <Text style={[styles.title, { color: palette.text }]}>
            Meeting Assignments
          </Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            Local Schedule Studio
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 18,
  },
  wordmarkBlock: {
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
