export const theme = {
  color: {
    background: {
      canvas: '#F5F5F5',
      surface: '#FFFFFF'
    },
    text: {
      primary: '#1F2933',
      secondary: '#52606D'
    },
    border: {
      default: '#E5E7EB'
    },
    brand: {
      primary: '#185839',
      accent: '#5fbd92'
    },
    success: '#185839',
    warning: '#B7791F',
    danger: '#C53030',
    focus: '#5fbd92'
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
    sm: '12px',
    md: '20px',
    lg: '24px',
    pill: '999px'
  },
  shadow: {
    card: '0 1px 3px rgba(24, 88, 57, 0.06), 0 8px 24px rgba(24, 88, 57, 0.06)'
  }
} as const;

export type AppTheme = typeof theme;
