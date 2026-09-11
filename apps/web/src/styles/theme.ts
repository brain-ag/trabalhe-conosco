export const theme = {
  color: {
    background: {
      canvas: '#F7F8F5',
      surface: '#FFFFFF'
    },
    text: {
      primary: '#1F2933',
      secondary: '#52606D'
    },
    border: {
      default: '#D9E2EC'
    },
    brand: {
      primary: '#2F6F4E',
      accent: '#B7791F'
    },
    success: '#2F855A',
    warning: '#B7791F',
    danger: '#C53030',
    focus: '#2563EB'
  },
  typography: {
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontSize: '28px', fontWeight: 700, lineHeight: '36px' },
    h2: { fontSize: '22px', fontWeight: 700, lineHeight: '30px' },
    h3: { fontSize: '18px', fontWeight: 600, lineHeight: '26px' },
    body: { fontSize: '16px', fontWeight: 400, lineHeight: '24px' },
    small: { fontSize: '14px', fontWeight: 400, lineHeight: '20px' }
  },
  space: {
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    6: '24px',
    8: '32px'
  },
  radius: {
    sm: '4px',
    md: '8px'
  }
} as const;

export type AppTheme = typeof theme;
