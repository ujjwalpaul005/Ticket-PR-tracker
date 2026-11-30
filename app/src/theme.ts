import { createTheme, alpha } from '@mui/material/styles';

const FONT_STACK =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export function buildTheme(mode: 'light' | 'dark') {
  const isDark = mode === 'dark';

  const bgDefault = isDark ? '#0b0f17' : '#f5f7fb';
  const bgPaper = isDark ? '#131a26' : '#ffffff';
  const divider = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)';
  const primary = isDark ? '#7c9cff' : '#4f46e5';

  return createTheme({
    palette: {
      mode,
      primary: { main: primary, light: isDark ? '#a5b8ff' : '#818cf8', dark: isDark ? '#5b7cf0' : '#4338ca' },
      secondary: { main: '#a855f7' },
      error: { main: isDark ? '#f87171' : '#ef4444' },
      warning: { main: isDark ? '#fbbf24' : '#f59e0b' },
      success: { main: isDark ? '#4ade80' : '#16a34a' },
      info: { main: isDark ? '#38bdf8' : '#0ea5e9' },
      background: { default: bgDefault, paper: bgPaper },
      divider,
      text: {
        primary: isDark ? '#e6edf7' : '#0f172a',
        secondary: isDark ? '#94a3b8' : '#64748b',
      },
      action: {
        hover: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)',
        selected: isDark ? alpha(primary, 0.16) : alpha(primary, 0.1),
      },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: FONT_STACK,
      fontSize: 13.5,
      h3: { fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' },
      h4: { fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontSize: 17, fontWeight: 650, letterSpacing: '-0.01em' },
      h6: { fontSize: 14.5, fontWeight: 650, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 650, letterSpacing: '-0.01em' },
      body2: { fontSize: 13 },
      caption: { fontSize: 11.5, letterSpacing: '0.01em' },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
    },
    shadows: [
      'none',
      isDark ? '0 1px 2px rgba(0,0,0,0.4)' : '0 1px 2px rgba(15,23,42,0.06)',
      isDark ? '0 2px 8px rgba(0,0,0,0.45)' : '0 2px 8px rgba(15,23,42,0.06)',
      isDark ? '0 4px 16px rgba(0,0,0,0.5)' : '0 4px 16px rgba(15,23,42,0.08)',
      isDark ? '0 8px 28px rgba(0,0,0,0.55)' : '0 8px 28px rgba(15,23,42,0.1)',
      ...Array(20).fill(isDark ? '0 12px 40px rgba(0,0,0,0.6)' : '0 12px 40px rgba(15,23,42,0.12)'),
    ] as any,
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            WebkitFontSmoothing: 'antialiased',
            MozOsxFontSmoothing: 'grayscale',
          },
          '*::-webkit-scrollbar': { width: 10, height: 10 },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: isDark ? 'rgba(148,163,184,0.25)' : 'rgba(15,23,42,0.18)',
            borderRadius: 8,
            border: `2px solid ${bgDefault}`,
          },
          '*::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: { borderColor: divider },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: `1px solid ${divider}`,
            borderRadius: 14,
            transition: 'box-shadow .18s ease, transform .18s ease, border-color .18s ease',
          },
        },
      },
      MuiCardActionArea: {
        styleOverrides: {
          root: {
            '&:hover': {
              '& .MuiCardActionArea-focusHighlight': { opacity: 0 },
            },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 9, paddingInline: 14 },
          sizeSmall: { paddingInline: 10, fontSize: 12.5 },
          containedPrimary: {
            background: isDark
              ? `linear-gradient(135deg, ${primary}, #6d5cf5)`
              : `linear-gradient(135deg, #4f46e5, #7c3aed)`,
            '&:hover': {
              background: isDark
                ? `linear-gradient(135deg, #8aa6ff, #7c6cf7)`
                : `linear-gradient(135deg, #4338ca, #6d28d9)`,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontSize: 11.5, height: 23, borderRadius: 7, fontWeight: 600 },
          sizeSmall: { height: 22 },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { padding: '9px 12px', fontSize: 12.5, borderColor: divider },
          head: {
            fontWeight: 650,
            whiteSpace: 'nowrap',
            fontSize: 11.5,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: isDark ? '#94a3b8' : '#64748b',
            backgroundColor: isDark ? 'rgba(148,163,184,0.05)' : 'rgba(15,23,42,0.025)',
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:hover': { backgroundColor: isDark ? 'rgba(148,163,184,0.05)' : 'rgba(15,23,42,0.025)' },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: { borderRadius: 10, transition: 'background-color .15s ease, color .15s ease' },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: { fontSize: 11.5, borderRadius: 8, padding: '6px 10px' },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 16, border: `1px solid ${divider}` },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 9 },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 12, border: '1px solid transparent' },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
    },
  });
}
