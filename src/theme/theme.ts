import { TextStyle } from 'react-native';

/**
 * SnapCal "Garmin" design tokens — dark, metric-dense, hairline borders, no
 * shadows. Every metric gets a small-caps grey label; that label style is 80%
 * of the look.
 */
export const theme = {
  colors: {
    background: '#0D0F12', // near-black charcoal
    card: '#1A1D22', // elevated card
    cardStroke: '#2A2E35', // 1px hairline borders
    accent: '#00B0FF', // Garmin data blue
    good: '#2ECC71',
    warn: '#F5B70A',
    bad: '#E74C3C',
    textPrimary: '#FFFFFF',
    textSecondary: '#8A919C', // labels, small caps
    overlay: 'rgba(0,0,0,0.6)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    card: 12,
    pill: 999,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  ring: {
    stroke: 14,
  },
  // Big, non-jittering numeral style for hero metrics.
  metric: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 56,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
    color: '#FFFFFF',
  } as TextStyle,
  // The Garmin ingredient: small-caps grey labels.
  label: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: '#8A919C',
  } as TextStyle,
} as const;

export type Theme = typeof theme;

/** Map a 0–1 confidence score to a bucket + label + color. */
export function confidenceBucket(score: number): {
  label: string;
  color: string;
} {
  if (score > 0.75) return { label: 'HIGH', color: theme.colors.good };
  if (score >= 0.4) return { label: 'MED', color: theme.colors.warn };
  return { label: 'LOW', color: theme.colors.bad };
}
