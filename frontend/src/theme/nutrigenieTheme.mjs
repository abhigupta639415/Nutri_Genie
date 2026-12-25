import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

const appFont = "'Anek Latin Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

// NutriGenie colors for Astryx components, as [light, dark]:
// curry leaf green, turmeric and beetroot on cool steel.
// After editing, run `npm run build:theme` to regenerate the files in ./built.
export const nutrigenieTheme = defineTheme({
  name: 'nutrigenie',
  extends: neutralTheme,
  tokens: {
    '--font-family-body': appFont,
    '--font-family-heading': appFont,
    '--color-accent': ['#14593B', '#F5BE2E'],
    '--color-on-accent': ['#ffffff', '#1D1600'],
    '--color-text-accent': ['#14593B', '#F5BE2E'],
    '--color-background-surface': ['#ffffff', '#173327'],
    '--color-background-body': ['#E9EEEC', '#0B1D15'],
    '--color-background-card': ['#ffffff', '#12291F'],
    '--color-background-popover': ['#ffffff', '#173327'],
    '--color-background-muted': ['#DFE7E3', '#0F241B'],
    '--color-text-primary': ['#10241B', '#EAF3EC'],
    '--color-text-secondary': ['#465B50', '#A3B8AC'],
    '--color-border': ['#CBD6D0', '#FFFFFF1F'],
    '--color-border-emphasized': ['#AFC0B7', '#4C6B5C'],
    '--color-border-control': ['#73897D', '#6E8A7C'],
    '--radius-element': '0.625rem',
    '--radius-container': '1rem',
  },
});
