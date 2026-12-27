import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface AnimatedSectionProps {
  readonly children: React.ReactNode;
  readonly direction?: 'up' | 'left' | 'right';
  readonly distance?: number;
  readonly duration?: number;
  readonly style?: StyleProp<ViewStyle>;
}

/**
 * Lightweight native-driver entrance wrapper for tab panels and step views.
 */
export function AnimatedSection({
  children,
  direction = 'up',
  distance = 10,
  duration = 210,
  style,
}: AnimatedSectionProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const offset = useRef(
    new Animated.Value(direction === 'left' ? -distance : distance),
  ).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!active) return;
        if (reduced) {
          opacity.setValue(1);
          offset.setValue(0);
          return;
        }
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(offset, {
            toValue: 0,
            duration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      })
      .catch(() => {
        if (active) {
          opacity.setValue(1);
          offset.setValue(0);
        }
      });

    return () => {
      active = false;
    };
  }, [duration, offset, opacity]);

  const transform =
    direction === 'up' ? [{ translateY: offset }] : [{ translateX: offset }];

  return (
    <Animated.View style={[{ opacity, transform }, style]}>
      {children}
    </Animated.View>
  );
}
