import type { AppTheme } from './theme';

declare module '@emotion/react' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Emotion Theme augmentation
  export interface Theme extends AppTheme {}
}
