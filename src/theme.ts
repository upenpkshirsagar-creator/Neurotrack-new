// Design tokens sampled from the NeuroTrack Figma export.
export const colors = {
  primary: '#1F6BFF',
  /** Every call-to-action button uses this colour, as a pill with a soft 15% shadow. */
  cta: '#1F6BFF',
  primarySoft: '#E8F0FF',
  purple: '#6D3FF0',
  purpleDark: '#5427D9',
  purpleSoft: '#F1ECFE',
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  border: '#E7EAF2',
  text: '#101828',
  textSecondary: '#475467',
  muted: '#667085',
  success: '#12B76A',
  successSoft: '#E7F8EF',
  danger: '#F04438',
  dangerSoft: '#FDECEB',
  warning: '#F79009',
  warningSoft: '#FFF3E2',
  memory: '#9B7BF3',
  memorySoft: '#F1ECFE',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 };

export const shadow = {
  shadowColor: '#1D2939',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

export const type = {
  h1: { fontSize: 26, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 17, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, color: colors.textSecondary, lineHeight: 22 },
  small: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  tiny: { fontSize: 11, color: colors.muted },
};

/** Shared shadow for call-to-action pills (15% opacity). */
export const ctaShadow = {
  shadowColor: '#1F6BFF',
  shadowOpacity: 0.15,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};
