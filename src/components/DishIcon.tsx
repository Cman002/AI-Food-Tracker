import React from 'react';
import Svg, { Circle, Rect, Path, Line, Ellipse } from 'react-native-svg';
import { DishType } from '../types';
import { theme } from '../theme/theme';

interface Props {
  type: DishType;
  size?: number;
  color?: string;
}

/** Consistent line-art dish icons (no photos, no emoji). */
export function DishIcon({ type, size = 40, color = theme.colors.accent }: Props) {
  const s = size;
  const sw = 2;
  const common = { stroke: color, strokeWidth: sw, fill: 'none' as const };

  switch (type) {
    case 'plate':
      return (
        <Svg width={s} height={s} viewBox="0 0 40 40">
          <Circle cx={20} cy={20} r={16} {...common} />
          <Circle cx={20} cy={20} r={9} {...common} strokeOpacity={0.5} />
        </Svg>
      );
    case 'bowl':
      return (
        <Svg width={s} height={s} viewBox="0 0 40 40">
          <Path d="M5 15 Q20 34 35 15" {...common} strokeLinecap="round" />
          <Line x1={4} y1={15} x2={36} y2={15} {...common} strokeLinecap="round" />
        </Svg>
      );
    case 'container':
      return (
        <Svg width={s} height={s} viewBox="0 0 40 40">
          <Rect x={8} y={13} width={24} height={20} rx={3} {...common} />
          <Line x1={5} y1={13} x2={35} y2={13} {...common} strokeLinecap="round" />
          <Line x1={16} y1={9} x2={24} y2={9} {...common} strokeLinecap="round" />
        </Svg>
      );
    case 'glass':
      return (
        <Svg width={s} height={s} viewBox="0 0 40 40">
          <Path d="M12 7 L14 33 L26 33 L28 7 Z" {...common} strokeLinejoin="round" />
        </Svg>
      );
    case 'mug':
      return (
        <Svg width={s} height={s} viewBox="0 0 40 40">
          <Rect x={9} y={11} width={18} height={20} rx={3} {...common} />
          <Path d="M27 16 Q34 16 34 21 Q34 26 27 26" {...common} strokeLinecap="round" />
        </Svg>
      );
    default:
      return (
        <Svg width={s} height={s} viewBox="0 0 40 40">
          <Ellipse cx={20} cy={20} rx={16} ry={16} {...common} />
        </Svg>
      );
  }
}
