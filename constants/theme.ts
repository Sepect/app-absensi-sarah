// Design tokens from "Anchor Precision" design system
export const Colors = {
  // Surface Colors
  surface: '#faf8ff',
  surfaceDim: '#d9d9e4',
  surfaceBright: '#faf8ff',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f3f3fd',
  surfaceContainer: '#ededf8',
  surfaceContainerHigh: '#e7e7f2',
  surfaceContainerHighest: '#e1e2ec',

  // On-Surface Colors
  onSurface: '#191b23',
  onSurfaceVariant: '#434654',
  inverseSurface: '#2e3038',
  inverseOnSurface: '#f0f0fb',

  // Outline
  outline: '#737685',
  outlineVariant: '#c3c6d6',
  surfaceTint: '#0c56d0',

  // Primary
  primary: '#003d9b',
  onPrimary: '#ffffff',
  primaryContainer: '#0052cc',
  onPrimaryContainer: '#c4d2ff',
  inversePrimary: '#b2c5ff',
  primaryFixed: '#dae2ff',
  primaryFixedDim: '#b2c5ff',
  onPrimaryFixed: '#001848',
  onPrimaryFixedVariant: '#0040a2',

  // Secondary
  secondary: '#5c5f60',
  onSecondary: '#ffffff',
  secondaryContainer: '#dee0e2',
  onSecondaryContainer: '#606365',
  secondaryFixed: '#e1e2e4',
  secondaryFixedDim: '#c5c6c8',
  onSecondaryFixed: '#191c1e',
  onSecondaryFixedVariant: '#444749',

  // Tertiary
  tertiary: '#7b2600',
  onTertiary: '#ffffff',
  tertiaryContainer: '#a33500',
  onTertiaryContainer: '#ffc6b2',
  tertiaryFixed: '#ffdbcf',
  tertiaryFixedDim: '#ffb59b',
  onTertiaryFixed: '#380d00',
  onTertiaryFixedVariant: '#812800',

  // Error
  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',

  // Background
  background: '#faf8ff',
  onBackground: '#191b23',
  surfaceVariant: '#e1e2ec',

  // Status Colors
  statusPresent: '#36B37E',
  statusLate: '#FFAB00',
  statusAbsent: '#FF5630',
  statusInfo: '#00B8D9',
  statusIzin: '#9B59B6',
};

export const Spacing = {
  unit: 4,
  gutterMobile: 16,
  gutterDesktop: 24,
  marginEdge: 20,
  stackSm: 8,
  stackMd: 16,
  stackLg: 24,
  stackXl: 32,
  stackXxl: 48,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
};

export const Typography = {
  headlineLg: {
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.64,
  },
  headlineLgMobile: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.24,
  },
  headlineMd: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    lineHeight: 28,
  },
  headlineSm: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    lineHeight: 26,
  },
  bodyLg: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMd: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  labelLg: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.15,
  },
  labelMd: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelSm: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
  monoStats: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
};

export const Shadows = {
  level1: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  level2: {
    shadowColor: '#0052cc',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  level3: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
};
