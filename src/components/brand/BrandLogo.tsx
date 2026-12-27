import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useAppTheme } from '../../state/ThemeContext';

export interface BrandLogoProps {
  readonly size?: number;
  readonly color?: string;
  readonly bgColor?: string;
}

export function BrandLogo({ size = 72, color, bgColor }: BrandLogoProps) {
  const { palette } = useAppTheme();
  const strokeColor = color ?? palette.accent;
  const surfaceColor = bgColor ?? palette.bg;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      accessibilityRole="image"
      accessibilityLabel="Meeting Assignments logo"
    >
      {/* Outer architectural schedule frame */}
      <Rect
        x={10}
        y={14}
        width={54}
        height={52}
        rx={11}
        ry={11}
        stroke={strokeColor}
        strokeWidth={3.5}
      />

      {/* Top binding ticks */}
      <Line
        x1={25}
        y1={8}
        x2={25}
        y2={20}
        stroke={strokeColor}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Line
        x1={49}
        y1={8}
        x2={49}
        y2={20}
        stroke={strokeColor}
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* Horizontal header divider */}
      <Line
        x1={10}
        y1={29}
        x2={64}
        y2={29}
        stroke={strokeColor}
        strokeWidth={3}
      />

      {/* Three clean schedule bars */}
      <Line
        x1={20}
        y1={38}
        x2={54}
        y2={38}
        stroke={strokeColor}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Line
        x1={20}
        y1={47}
        x2={46}
        y2={47}
        stroke={strokeColor}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Line
        x1={20}
        y1={56}
        x2={38}
        y2={56}
        stroke={strokeColor}
        strokeWidth={3.2}
        strokeLinecap="round"
      />

      {/* Lower-right precision checkmark badge */}
      <Circle
        cx={58}
        cy={58}
        r={13}
        fill={surfaceColor}
        stroke={strokeColor}
        strokeWidth={3.5}
      />
      <Path
        d="M52.5 58.2 L56.3 62 L63.8 54.5"
        stroke={strokeColor}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
