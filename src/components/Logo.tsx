import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { theme } from '../theme/theme';

interface Props {
  size?: number;
  appleColor?: string;
  dropColor?: string;
}

/**
 * SnapCal mark: a simplified apple (nutrition) cradling a water droplet
 * (hydration). Line-art apple body + leaf, solid accent droplet in the center.
 */
export function Logo({
  size = 64,
  appleColor = theme.colors.textPrimary,
  dropColor = theme.colors.accent,
}: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {/* apple body — two lobes with a dip at the top */}
      <Path
        d="M32 22
           C 27 15, 16 15, 13 26
           C 10 37, 17 51, 26 52
           C 29 52.5, 30.5 51, 32 51
           C 33.5 51, 35 52.5, 38 52
           C 47 51, 54 37, 51 26
           C 48 15, 37 15, 32 22 Z"
        stroke={appleColor}
        strokeWidth={3}
        fill="none"
        strokeLinejoin="round"
      />
      {/* stem */}
      <Path d="M32 22 L32 12" stroke={appleColor} strokeWidth={3} strokeLinecap="round" />
      {/* leaf */}
      <Path
        d="M32 14 C 37 8, 45 9, 45 9 C 45 9, 44 17, 36 17 C 33 17, 32 15, 32 14 Z"
        fill={appleColor}
      />
      {/* water droplet in the center */}
      <Path
        d="M32 27
           C 27 34, 27 40, 32 43
           C 37 40, 37 34, 32 27 Z"
        fill={dropColor}
      />
    </Svg>
  );
}
