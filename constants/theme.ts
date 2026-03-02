import { Platform } from 'react-native';

// Dark-only palette (app is dark mode only)
export const Colors = {
  light: {
    // Keep light entries so existing useColorScheme hooks compile,
    // but the app forces dark mode everywhere.
    text: '#ECEDEE',
    background: '#0D0F10',
    surface: '#1A1D1E',
    surfaceElevated: '#242829',
    border: '#2C3133',
    tint: '#00BFA5',
    tintMuted: '#005F52',
    textSecondary: '#8A9299',
    danger: '#E53935',
    success: '#43A047',
    tabIconDefault: '#6B7880',
    tabIconSelected: '#00BFA5',
    icon: '#8A9299',
  },
  dark: {
    text: '#ECEDEE',
    background: '#0D0F10',
    surface: '#1A1D1E',
    surfaceElevated: '#242829',
    border: '#2C3133',
    tint: '#00BFA5',
    tintMuted: '#005F52',
    textSecondary: '#8A9299',
    danger: '#E53935',
    success: '#43A047',
    tabIconDefault: '#6B7880',
    tabIconSelected: '#00BFA5',
    icon: '#8A9299',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 6,
  md: 12,
  lg: 18,
  xl: 24,
  full: 9999,
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

// Sticker colors for cube diagrams
export const StickerColors: Record<string, string> = {
  y: '#FFD500', // yellow (U face)
  b: '#0046AD', // blue  (B face)
  g: '#009B48', // green (F face)
  r: '#B90000', // red   (R face)
  o: '#FF5800', // orange (L face)
  w: '#FFFFFF', // white (D face)
  l: '#2C3133', // neutral/look — matches border color
};
