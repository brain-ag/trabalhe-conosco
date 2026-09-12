import { css, useTheme } from '@emotion/react';
import type { CropResponse } from '../../services/types';

export interface CropChipProps {
  crop: CropResponse;
  harvestLabel: string;
  removable?: boolean;
  onRemove?: () => void;
}

export function CropChip({
  crop,
  harvestLabel,
  removable = false,
  onRemove
}: CropChipProps) {
  const theme = useTheme();

  return (
    <li
      css={css({
        display: 'inline-flex',
        alignItems: 'center',
        gap: theme.space[2],
        minHeight: '36px',
        padding: removable
          ? `${theme.space[1]} ${theme.space[2]} ${theme.space[1]} ${theme.space[3]}`
          : `${theme.space[1]} ${theme.space[3]}`,
        borderRadius: theme.radius.pill,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.canvas,
        listStyle: 'none',
        fontSize: theme.typography.small.fontSize,
        fontWeight: 500,
        color: theme.color.text.primary
      })}
    >
      <span>{crop.name}</span>
      {removable ? (
        <button
          type="button"
          aria-label={`Remover ${crop.name} de ${harvestLabel}`}
          title={`Remover ${crop.name}`}
          onClick={onRemove}
          css={css({
            appearance: 'none',
            border: 'none',
            background: 'transparent',
            color: theme.color.text.secondary,
            cursor: 'pointer',
            fontSize: theme.typography.body.fontSize,
            fontWeight: 700,
            lineHeight: 1,
            minHeight: '32px',
            minWidth: '32px',
            padding: theme.space[1],
            borderRadius: theme.radius.sm,
            '&:hover': {
              color: theme.color.danger,
              backgroundColor: theme.color.background.surface
            }
          })}
        >
          ×
        </button>
      ) : null}
    </li>
  );
}
