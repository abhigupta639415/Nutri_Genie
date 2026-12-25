import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

// Same font stack as src/index.css.
const appFont =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif";

// NutriGenie colors for Astryx components, as [light, dark].
// After editing, run `npm run build:theme` to regenerate the files in ./built.
export const nutrigenieTheme = defineTheme({
  name: 'nutrigenie',
  extends: neutralTheme,
  tokens: {
    '--font-family-body': appFont,
    '--font-family-heading': appFont,
    '--color-accent': ['#6758ea', '#6758ea'],
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-text-accent': ['#5342d8', '#b3acf8'],
    '--color-background-surface': ['#ffffff', '#1B2138'],
    '--color-background-body': ['#f8fafc', '#090D16'],
    '--color-background-card': ['#ffffff', '#161B2E'],
    '--color-background-popover': ['#ffffff', '#1B2138'],
    '--color-background-muted': ['#f1f5f9', '#0F1424'],
    '--color-text-primary': ['#0f172a', '#f1f5f9'],
    '--color-text-secondary': ['#475569', '#94a3b8'],
    '--color-border': ['#e2e8f0', '#ffffff1A'],
    '--color-border-emphasized': ['#cbd5e1', '#475569'],
    '--color-border-control': ['#94a3b8', '#64748b'],
    '--radius-container': '1.25rem',
  },
});
