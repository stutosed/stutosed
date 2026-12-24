export const darkTheme = {
  bg: '#000000',
  bgCard: '#0a0a0a',
  bgCardHover: '#141414',
  bgCardSubtle: '#060606',
  bgOverlay: '#000000',
  bgInput: '#0a0a0a',
  bgPlayer: '#000000',
  border: '#1f1f1f',
  borderSubtle: '#141414',
  borderHover: '#cc785c',
  accent: '#cc785c',
  accentHover: '#e08a6e',
  accentGlow: 'rgba(204,120,92,0.35)',
  text: '#f5f4f0',
  textMuted: '#a6a29a',
  textDim: '#736f67',

  beuBlue: '#60a5fa',
  beuDim: 'rgba(96,165,250,0.12)',
  govtIndigo: '#818cf8',
  govtDim: 'rgba(129,140,248,0.12)',
  green: '#4ade80',
  greenDim: 'rgba(74,222,128,0.15)',
  orange: '#fbbf24',
  purple: '#c084fc',
  red: '#f87171',
  yellow: '#facc15',
  watchedGlow: 'rgba(74,222,128,0.25)',
  watchedBorder: '#4ade80',
};

export const lightTheme = {
  bg: '#faf9f5',
  bgCard: '#ffffff',
  bgCardHover: '#f7f5f0',
  bgCardSubtle: '#f4efe6',
  bgOverlay: '#faf9f5',
  bgInput: '#f4efe6',
  bgPlayer: '#181715',
  border: '#e8e2d8',
  borderSubtle: '#f0eae1',
  borderHover: '#cc785c',
  accent: '#cc785c',
  accentHover: '#b35f44',
  accentGlow: 'rgba(204,120,92,0.28)',
  text: '#141413',
  textMuted: '#5c5953',
  textDim: '#8a867e',

  beuBlue: '#2563eb',
  beuDim: 'rgba(37,99,235,0.08)',
  govtIndigo: '#4f46e5',
  govtDim: 'rgba(79,70,229,0.08)',
  green: '#16a34a',
  greenDim: 'rgba(22,163,74,0.12)',
  orange: '#d97706',
  purple: '#9333ea',
  red: '#dc2626',
  yellow: '#ca8a04',
  watchedGlow: 'rgba(22,163,74,0.25)',
  watchedBorder: '#16a34a',
};

export type ThemeColors = typeof darkTheme;
export type BrandTheme = 'default' | 'stumaa';

export const stumaaDarkTheme: ThemeColors = {
  bg: '#000000',
  bgCard: '#070709',
  bgCardHover: '#100d14',
  bgCardSubtle: '#050507',
  bgOverlay: '#000000',
  bgInput: '#0a0a0e',
  bgPlayer: '#000000',
  border: 'rgba(255,255,255,0.10)',
  borderSubtle: 'rgba(255,255,255,0.06)',
  borderHover: '#a855f7',
  accent: '#a855f7',
  accentHover: '#d8b4fe',
  accentGlow: 'rgba(168,85,247,0.38)',
  text: '#ffffff',
  textMuted: '#d4d4d8',
  textDim: '#8b8794',

  beuBlue: '#60a5fa',
  beuDim: 'rgba(96,165,250,0.12)',
  govtIndigo: '#c084fc',
  govtDim: 'rgba(168,85,247,0.14)',
  green: '#4ade80',
  greenDim: 'rgba(74,222,128,0.15)',
  orange: '#fbbf24',
  purple: '#c084fc',
  red: '#f87171',
  yellow: '#facc15',
  watchedGlow: 'rgba(74,222,128,0.25)',
  watchedBorder: '#4ade80',
};

export const stumaaLightTheme: ThemeColors = {
  bg: '#f7f3fc',
  bgCard: '#ffffff',
  bgCardHover: '#f1eaf9',
  bgCardSubtle: '#ede4f7',
  bgOverlay: '#f7f3fc',
  bgInput: '#ede4f7',
  bgPlayer: '#140a24',
  border: '#dfd2f0',
  borderSubtle: '#eae1f5',
  borderHover: '#9333ea',
  accent: '#9333ea',
  accentHover: '#7e22ce',
  accentGlow: 'rgba(147,51,234,0.3)',
  text: '#1a1026',
  textMuted: '#5b4b73',
  textDim: '#84739e',

  beuBlue: '#2563eb',
  beuDim: 'rgba(37,99,235,0.08)',
  govtIndigo: '#9333ea',
  govtDim: 'rgba(147,51,234,0.1)',
  green: '#16a34a',
  greenDim: 'rgba(22,163,74,0.12)',
  orange: '#d97706',
  purple: '#9333ea',
  red: '#dc2626',
  yellow: '#ca8a04',
  watchedGlow: 'rgba(22,163,74,0.25)',
  watchedBorder: '#16a34a',
};

export function getThemeColors(mode: 'light' | 'dark', brand: BrandTheme): ThemeColors {
  if (brand === 'stumaa') {
    return mode === 'light' ? stumaaLightTheme : stumaaDarkTheme;
  }
  return mode === 'light' ? lightTheme : darkTheme;
}

export const colors = darkTheme; // Default mobile theme is dark
