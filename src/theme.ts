import { createTheme } from '@mui/material/styles';

function kebabCamel(name: string) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

const lightColorEntries = [
  ['ink950', '#0B0F14'],
  ['ink900', '#141A21'],
  ['ink800', '#1E2731'],
  ['ink700', '#33404D'],
  ['ink600', '#4C5A69'],
  ['ink500', '#6B7A8C'],
  ['ink400', '#94A1B0'],
  ['ink300', '#BFC8D3'],
  ['ink200', '#DCE3EA'],
  ['ink100', '#EDF1F5'],
  ['ink50', '#F6F8FA'],

  ['brand500', '#2E4FD7'],
  ['brand400', '#4E6BEA'],
  ['brand300', '#7C93F4'],
  ['brand100', '#E7ECFD'],
  ['brand50', '#F2F5FE'],
  ['brandDark', '#1B36A8'],

  ['amber500', '#F2B705'],
  ['amber300', '#FFD54F'],
  ['amber100', '#FFF4CC'],
  ['amberDark', '#B37F00'],

  ['green500', '#2E7D5B'],
  ['green100', '#E3F3EC'],
  ['red500', '#C33B3B'],
  ['red100', '#FBEAEA'],
  ['orange500', '#B26A00'],

  ['textSecondary', '#6B7A8C'],
  ['paper', '#FFFFFF'],
  ['desk', '#E9EDF2'],
  ['divider', '#E2E8EF'],
  ['scrim', 'rgba(11, 15, 20, 0.45)'],
] as const;

const lightColorValues = Object.fromEntries(lightColorEntries) as Record<string, string>;

const darkColorValues: Record<string, string> = {
  ink950: '#F6F8FA',
  ink900: '#EDF1F5',
  ink800: '#DCE3EA',
  ink700: '#BFC8D3',
  ink600: '#94A1B0',
  ink500: '#6B7A8C',
  ink400: '#4C5A69',
  ink300: '#3A475B',
  ink200: '#263140',
  ink100: '#1E2731',
  ink50: '#13181E',

  brand500: '#4F74FF',
  brand400: '#718CF8',
  brand300: '#89A1F6',
  brand100: '#1B2A55',
  brand50: '#142143',
  brandDark: '#365CE8',

  amber500: '#FFC737',
  amber300: '#FFD966',
  amber100: '#322700',
  amberDark: '#D49A00',

  green500: '#3BD994',
  green100: '#163024',
  red500: '#E56C6C',
  red100: '#372124',
  orange500: '#D48A2A',

  textSecondary: '#9FB0C4',
  paper: '#17202A',
  desk: '#0E141A',
  divider: '#243140',
  scrim: 'rgba(0, 0, 0, 0.62)',
};

export const tokens = {
  color: Object.fromEntries(
    lightColorEntries.map(([key, value]) => [key, `var(--docink-${kebabCamel(key)},${value})`]),
  ) as Record<string, string>,
  radius: {
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    pill: 999,
  },
  size: {
    appBar: 56,
    toolbar: 48,
    control: 36,
    controlSm: 30,
    touchTarget: 44,
    thumbRail: 208,
    thumbWidth: 132,
    statusBar: 26,
  },
  shadow: {
    raised: '0 1px 2px rgba(11,15,20,0.06), 0 1px 3px rgba(11,15,20,0.08)',
    floating: '0 2px 6px rgba(11,15,20,0.08), 0 8px 24px rgba(11,15,20,0.06)',
    page: '0 1px 2px rgba(11, 15, 20, 0.10), 0 10px 30px rgba(11, 15, 20, 0.14)',
    popover: '0 8px 32px rgba(11,15,20,0.18)',
  },
  font: {
    family:
      'Inter, "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
    mono: '"Cascadia Code", "SF Mono", Consolas, "Liberation Mono", monospace',
  },
  toolColor: {
    pen: 'var(--docink-ink-950,#0B0F14)',
    highlighter: 'var(--docink-amber-500,#F2B705)',
    swatches: ['#111111', '#4C5A69', '#C33B3B', '#B26A00', '#2E7D5B', '#2E4FD7', '#6A3FB5', '#D6336C'],
    highlightSwatches: ['#F2B705', '#9BE36B', '#7CD4FD', '#FFA8C7', '#C9A7FF', '#FFC48C'],
  },
} as const;

const lightCssVars = Object.fromEntries(lightColorEntries.map(([key, value]) => [`--docink-${kebabCamel(key)}`, value]));

const darkCssVars = Object.fromEntries(Object.keys(lightColorValues).map((key) => [`--docink-${kebabCamel(key)}`, darkColorValues[key]]));

const appShellCssVars = {
  '--docink-app-bar-bg': 'rgba(255, 255, 255, 0.9)',
};

const darkAppShellCssVars = {
  '--docink-app-bar-bg': 'rgba(23, 32, 42, 0.9)',
};

export const theme = createTheme({
  spacing: 4,
  shape: { borderRadius: tokens.radius.md },
  palette: {
    mode: 'light',
    primary: {
      main: lightColorValues.brand500,
      light: lightColorValues.brand400,
      dark: lightColorValues.brandDark,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: lightColorValues.amber500,
      light: lightColorValues.amber300,
      dark: lightColorValues.amberDark,
      contrastText: lightColorValues.ink900,
    },
    success: { main: lightColorValues.green500 },
    warning: { main: lightColorValues.orange500 },
    error: { main: lightColorValues.red500 },
    background: { default: lightColorValues.ink50, paper: lightColorValues.paper },
    divider: lightColorValues.divider,
    text: {
      primary: lightColorValues.ink900,
      // CSS-var token so secondary text flips to a lighter value in dark scheme
      // (static #6B7A8C fell below contrast thresholds on dark surfaces).
      secondary: 'var(--docink-text-secondary,#6B7A8C)',
      disabled: lightColorValues.ink400,
    },
  },
  typography: {
    fontFamily: tokens.font.family,
    h1: { fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2 },
    h2: { fontSize: 22, fontWeight: 650, letterSpacing: '-0.015em', lineHeight: 1.25 },
    h3: { fontSize: 18, fontWeight: 650, letterSpacing: '-0.01em', lineHeight: 1.3 },
    h4: { fontSize: 16, fontWeight: 650, letterSpacing: '-0.005em', lineHeight: 1.35 },
    h5: { fontSize: 15, fontWeight: 600, lineHeight: 1.35 },
    h6: { fontSize: 14, fontWeight: 600, lineHeight: 1.35 },
    subtitle1: { fontSize: 14, fontWeight: 600, lineHeight: 1.4 },
    subtitle2: {
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      lineHeight: 1.4,
    },
    body1: { fontSize: 14, fontWeight: 400, lineHeight: 1.55 },
    body2: { fontSize: 13, fontWeight: 400, lineHeight: 1.5 },
    button: { fontSize: 13, fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    caption: { fontSize: 11, fontWeight: 500, lineHeight: 1.4 },
    overline: { fontSize: 10, fontWeight: 700, letterSpacing: '0.08em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { height: '100%' },
        body: {
          height: '100%',
          backgroundColor: tokens.color.ink50,
          color: tokens.color.ink900,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          overscrollBehavior: 'none',
        },
        '#root': { height: '100%' },
        '::selection': { backgroundColor: tokens.color.brand100 },
        '*:focus-visible': { outline: `2px solid ${tokens.color.brand500}`, outlineOffset: 2 },
        '*::-webkit-scrollbar': { width: 10, height: 10 },
        '*::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
        '*::-webkit-scrollbar-thumb': {
          backgroundColor: tokens.color.ink300,
          borderRadius: tokens.radius.pill,
          border: '2px solid transparent',
          backgroundClip: 'content-box',
        },
        '*::-webkit-scrollbar-thumb:hover': { backgroundColor: tokens.color.ink400 },
        ':root': {
          ...lightCssVars,
          ...appShellCssVars,
        },
        'html[data-color-scheme="dark"]': {
          ...darkCssVars,
          ...darkAppShellCssVars,
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.001ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.001ms !important',
            scrollBehavior: 'auto !important',
          },
        },
        '@media (pointer: coarse)': {
          'button, [role="button"]': { minHeight: 44, minWidth: 44 },
        },
        '@media (prefers-color-scheme: dark)': {
          ':root:not([data-color-scheme="light"])': {
            ...darkCssVars,
            ...darkAppShellCssVars,
          },
        },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'transparent' },
      styleOverrides: {
        root: {
          backgroundColor: 'var(--docink-app-bar-bg,rgba(255,255,255,0.9))',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${tokens.color.divider}`,
          color: tokens.color.ink900,
        },
      },
    },
    MuiToolbar: {
      styleOverrides: {
        root: {
          minHeight: tokens.size.appBar,
          paddingLeft: 16,
          paddingRight: 12,
          '@media (min-width:0px)': { minHeight: tokens.size.appBar },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 34,
          borderRadius: tokens.radius.md,
          paddingLeft: 12,
          paddingRight: 12,
          gap: 6,
          '&:hover': { backgroundColor: tokens.color.ink100 },
        },
        sizeSmall: { minHeight: 30, paddingLeft: 10, paddingRight: 10, fontSize: 12 },
        containedPrimary: {
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
          '&:hover': { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.md,
          color: tokens.color.ink600,
          transition: 'background-color 120ms ease, color 120ms ease',
          '&:hover': { backgroundColor: tokens.color.ink100, color: tokens.color.ink900 },
          '&:focus-visible': { outline: `2px solid ${tokens.color.brand500}`, outlineOffset: 2 },
          '&.Mui-disabled': { opacity: 1, color: tokens.color.ink400 },
        },
        sizeSmall: { width: tokens.size.controlSm, height: tokens.size.controlSm, padding: 6 },
        sizeMedium: { width: tokens.size.control, height: tokens.size.control, padding: 8 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          border: 0,
          borderRadius: tokens.radius.md,
          height: tokens.size.control,
          padding: 8,
          color: tokens.color.ink600,
          '&:hover': { backgroundColor: tokens.color.ink100, color: tokens.color.ink900 },
          '&.Mui-selected': {
            backgroundColor: tokens.color.brand100,
            color: tokens.color.brand500,
            '&:hover': { backgroundColor: tokens.color.brand100 },
          },
          '&.Mui-disabled': { opacity: 1, color: tokens.color.ink400 },
          '&:focus-visible': { outline: `2px solid ${tokens.color.brand500}`, outlineOffset: 2 },
        },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true, enterDelay: 450, leaveDelay: 60 },
      styleOverrides: {
        tooltip: {
          backgroundColor: tokens.color.ink900,
          color: tokens.color.ink50,
          fontSize: 11,
          fontWeight: 500,
          padding: '5px 8px',
          borderRadius: tokens.radius.sm,
          boxShadow: tokens.shadow.raised,
        },
        arrow: { color: tokens.color.ink900 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundColor: tokens.color.paper },
        rounded: { borderRadius: tokens.radius.lg },
      },
    },
    MuiMenu: {
      defaultProps: { transitionDuration: 120 },
      styleOverrides: {
        paper: {
          backgroundColor: tokens.color.paper,
          borderRadius: tokens.radius.lg,
          border: `1px solid ${tokens.color.divider}`,
          boxShadow: tokens.shadow.popover,
          minWidth: 220,
          padding: 4,
        },
        list: { padding: 0 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.sm,
          minHeight: 34,
          gap: 10,
          fontSize: 13,
          paddingLeft: 10,
          paddingRight: 14,
          '&.Mui-selected': { backgroundColor: tokens.color.brand50 },
          '&:focus-visible': { outline: `2px solid ${tokens.color.brand500}`, outlineOffset: 2 },
        },
      },
    },
    MuiDivider: { styleOverrides: { root: { borderColor: tokens.color.divider } } },
    MuiChip: {
      styleOverrides: {
        root: { height: 24, borderRadius: tokens.radius.pill, fontSize: 11, fontWeight: 600, color: tokens.color.ink900, backgroundColor: tokens.color.ink100 },
        label: { paddingLeft: 8, paddingRight: 8 },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: { color: tokens.color.ink600, minWidth: 32 },
      },
    },
    MuiSlider: {
      defaultProps: { size: 'small' },
      styleOverrides: {
        root: { height: 4, padding: '10px 0' },
        thumb: { width: 14, height: 14, boxShadow: tokens.shadow.raised },
        rail: { backgroundColor: tokens.color.ink200 },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: { fontSize: 13, color: tokens.color.ink900 },
        input: { paddingTop: 6, paddingBottom: 6 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.paper,
          '& fieldset': { borderColor: tokens.color.ink200 },
          '&:hover fieldset': { borderColor: tokens.color.ink300 },
          '&.Mui-focused fieldset': { borderColor: tokens.color.brand500 },
        },
        input: { paddingLeft: 8, paddingRight: 8 },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { padding: 8 },
        thumb: { boxShadow: tokens.shadow.raised },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          backgroundColor: tokens.color.paper,
          borderRadius: tokens.radius.lg,
          border: `1px solid ${tokens.color.divider}`,
          boxShadow: tokens.shadow.popover,
        },
      },
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: { root: { fontWeight: 600 } },
    },
  },
});
