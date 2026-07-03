import React from 'react';
import Svg, { Path, Circle, Rect, Line } from 'react-native-svg';
import { theme } from '../theme/theme';

/**
 * SnapCal line-art icons — thin strokes, minimal geometry, no extra detail.
 */
export type IconName =
  | 'close'
  | 'plus'
  | 'minus'
  | 'trash'
  | 'pencil'
  | 'camera'
  | 'image'
  | 'skip'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'chevron-down'
  | 'arrow-right'
  | 'info'
  | 'alert'
  | 'cube'
  | 'droplet'
  | 'trending-up'
  | 'trending-down'
  | 'check-circle'
  | 'check-done'
  | 'bars'
  | 'gear'
  | 'plate'
  | 'shield'
  | 'external'
  | 'plus-circle'
  | 'flag'
  | 'barbell'
  | 'heart'
  | 'checkbox'
  | 'square'
  | 'copy';

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

const STROKE = 1.75;

export function Icon({ name, size = 24, color = theme.colors.textPrimary }: Props) {
  const s = { stroke: color, strokeWidth: STROKE, fill: 'none' } as const;
  const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {render(name, color, s, round)}
    </Svg>
  );
}

function render(
  name: IconName,
  color: string,
  s: { stroke: string; strokeWidth: number; fill: string },
  round: { strokeLinecap: 'round'; strokeLinejoin: 'round' },
) {
  switch (name) {
    case 'close':
      return (
        <>
          <Path d="M6.5 6.5 L17.5 17.5" {...s} {...round} />
          <Path d="M17.5 6.5 L6.5 17.5" {...s} {...round} />
        </>
      );
    case 'plus':
      return (
        <>
          <Path d="M12 6 V18" {...s} {...round} />
          <Path d="M6 12 H18" {...s} {...round} />
        </>
      );
    case 'minus':
      return <Path d="M6 12 H18" {...s} {...round} />;
    case 'trash':
      return (
        <>
          <Path d="M5 7 H19" {...s} {...round} />
          <Path d="M9.5 7 V5.5 H14.5 V7" {...s} {...round} />
          <Path d="M7 7 L8 19 H16 L17 7" {...s} {...round} />
        </>
      );
    case 'pencil':
      return (
        <>
          <Path d="M5.5 18.5 L5.5 15 L15 5.5 L18.5 9 L9 18.5 Z" {...s} {...round} />
          <Path d="M13.5 7 L17 10.5" {...s} {...round} />
        </>
      );
    case 'camera':
      return (
        <>
          <Rect x="4" y="7.5" width="16" height="11.5" rx="2" {...s} {...round} />
          <Circle cx="12" cy="13" r="3" {...s} {...round} />
        </>
      );
    case 'image':
      return (
        <>
          <Rect x="4" y="5.5" width="16" height="13" rx="2" {...s} {...round} />
          <Circle cx="9" cy="10" r="1.25" fill={color} stroke="none" />
          <Path d="M5.5 16.5 L10 12 L13 15 L16.5 11.5 L19.5 15" {...s} {...round} />
        </>
      );
    case 'skip':
      return (
        <>
          <Path d="M7 6.5 L14.5 12 L7 17.5 Z" fill={color} stroke="none" />
          <Path d="M17 7 V17" {...s} {...round} />
        </>
      );
    case 'chevron-left':
      return <Path d="M14.5 6 L8.5 12 L14.5 18" {...s} {...round} />;
    case 'chevron-right':
      return <Path d="M9.5 6 L15.5 12 L9.5 18" {...s} {...round} />;
    case 'chevron-up':
      return <Path d="M6 14.5 L12 8.5 L18 14.5" {...s} {...round} />;
    case 'chevron-down':
      return <Path d="M6 9.5 L12 15.5 L18 9.5" {...s} {...round} />;
    case 'arrow-right':
      return (
        <>
          <Path d="M5 12 H18" {...s} {...round} />
          <Path d="M13 7 L18 12 L13 17" {...s} {...round} />
        </>
      );
    case 'info':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...s} {...round} />
          <Path d="M12 11 V16" {...s} {...round} />
          <Circle cx="12" cy="8" r="0.75" fill={color} stroke="none" />
        </>
      );
    case 'alert':
      return (
        <>
          <Path d="M12 4.5 L20 19 H4 Z" {...s} {...round} />
          <Path d="M12 10 V14" {...s} {...round} />
          <Circle cx="12" cy="16.5" r="0.75" fill={color} stroke="none" />
        </>
      );
    case 'cube':
      return (
        <>
          <Path d="M12 4 L19 7.5 V16.5 L12 20 L5 16.5 V7.5 Z" {...s} {...round} />
          <Path d="M5 7.5 L12 11.5 L19 7.5" {...s} {...round} />
          <Path d="M12 11.5 V20" {...s} {...round} />
        </>
      );
    case 'droplet':
      return <Path d="M12 4.5 C9 9.5 9 14 12 17 C15 14 15 9.5 12 4.5 Z" {...s} {...round} />;
    case 'trending-up':
      return (
        <>
          <Path d="M4.5 15.5 L10 10 L14 13.5 L19.5 7.5" {...s} {...round} />
          <Path d="M14.5 7.5 H19.5 V12.5" {...s} {...round} />
        </>
      );
    case 'trending-down':
      return (
        <>
          <Path d="M4.5 8.5 L10 14 L14 10.5 L19.5 16.5" {...s} {...round} />
          <Path d="M14.5 16.5 H19.5 V11.5" {...s} {...round} />
        </>
      );
    case 'check-circle':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...s} {...round} />
          <Path d="M8.5 12 L11 14.5 L15.5 9.5" {...s} {...round} />
        </>
      );
    case 'check-done':
      return (
        <>
          <Path d="M3.5 13 L7 16.5 L13.5 8.5" {...s} {...round} />
          <Path d="M11.5 15.5 L20 7" {...s} {...round} />
        </>
      );
    case 'bars':
      return (
        <>
          <Path d="M5 19 H19" {...s} {...round} />
          <Line x1="8" y1="19" x2="8" y2="13" {...s} {...round} />
          <Line x1="12" y1="19" x2="12" y2="9" {...s} {...round} />
          <Line x1="16" y1="19" x2="16" y2="15" {...s} {...round} />
        </>
      );
    case 'gear':
      return (
        <>
          <Circle cx="12" cy="12" r="2.75" {...s} {...round} />
          <Path
            d="M12 4 V6 M12 18 V20 M4 12 H6 M18 12 H20 M6.1 6.1 L7.5 7.5 M16.5 16.5 L17.9 17.9 M17.9 6.1 L16.5 7.5 M7.5 16.5 L6.1 17.9"
            {...s}
            {...round}
          />
        </>
      );
    case 'plate':
      return <Circle cx="12" cy="12.5" r="7" {...s} {...round} />;
    case 'shield':
      return (
        <>
          <Path d="M12 4 L18.5 6.5 V11.5 C18.5 15.5 15.5 18.5 12 20 C8.5 18.5 5.5 15.5 5.5 11.5 V6.5 Z" {...s} {...round} />
          <Path d="M9.5 12 L11.5 14 L15 10" {...s} {...round} />
        </>
      );
    case 'external':
      return (
        <>
          <Path d="M13.5 5 H19 V10.5" {...s} {...round} />
          <Path d="M19 5 L10.5 13.5" {...s} {...round} />
          <Path d="M16.5 13.5 V18.5 H6.5 V8.5 H11.5" {...s} {...round} />
        </>
      );
    case 'plus-circle':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...s} {...round} />
          <Path d="M12 8.5 V15.5" {...s} {...round} />
          <Path d="M8.5 12 H15.5" {...s} {...round} />
        </>
      );
    case 'flag':
      return (
        <>
          <Path d="M6.5 4 V20" {...s} {...round} />
          <Path d="M6.5 5 H16 L13.5 8.5 L16 12 H6.5" {...s} {...round} />
        </>
      );
    case 'barbell':
      return (
        <>
          <Rect x="3.5" y="9.5" width="2.5" height="5" rx="0.75" {...s} {...round} />
          <Rect x="18" y="9.5" width="2.5" height="5" rx="0.75" {...s} {...round} />
          <Path d="M6 12 H18" {...s} {...round} />
        </>
      );
    case 'heart':
      return (
        <Path
          d="M12 18.5 C6.5 14 5.5 9 8.5 7.5 C10.5 6.5 12 8 12 8 C12 8 13.5 6.5 15.5 7.5 C18.5 9 17.5 14 12 18.5 Z"
          {...s}
          {...round}
        />
      );
    case 'square':
      return <Rect x="5" y="5" width="14" height="14" rx="2.5" {...s} {...round} />;
    case 'checkbox':
      return (
        <>
          <Rect x="5" y="5" width="14" height="14" rx="2.5" {...s} {...round} />
          <Path d="M8.5 12 L11 14.5 L15.5 9.5" {...s} {...round} />
        </>
      );
    case 'copy':
      return (
        <>
          <Rect x="9" y="9" width="10" height="10" rx="2" {...s} {...round} />
          <Path d="M15 9 V7 A1.5 1.5 0 0 0 13.5 5.5 H7 A1.5 1.5 0 0 0 5.5 7 V13.5 A1.5 1.5 0 0 0 7 15 H9" {...s} {...round} />
        </>
      );
    default:
      return null;
  }
}
