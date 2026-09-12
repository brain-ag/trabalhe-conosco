import { css, keyframes, useTheme } from '@emotion/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type NotificationToastVariant = 'success' | 'error';

export interface NotificationToastProps {
  variant: NotificationToastVariant;
  message: string;
  title?: string;
  /** Auto-hide after ms. Omit to keep visible while mounted. */
  autoDismissMs?: number;
  onDismiss?: () => void;
}

const slideIn = keyframes({
  from: {
    opacity: 0,
    transform: 'translateY(-8px) scale(0.98)'
  },
  to: {
    opacity: 1,
    transform: 'translateY(0) scale(1)'
  }
});

export function NotificationToast({
  variant,
  message,
  title,
  autoDismissMs,
  onDismiss
}: NotificationToastProps) {
  const theme = useTheme();
  const [visible, setVisible] = useState(true);
  const accent =
    variant === 'success' ? theme.color.success : theme.color.danger;
  const liveRole = variant === 'success' ? 'status' : 'alert';

  useEffect(() => {
    if (autoDismissMs === undefined) {
      return;
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, autoDismissMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [autoDismissMs, onDismiss]);

  if (!visible || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role={liveRole}
      aria-live={variant === 'success' ? 'polite' : 'assertive'}
      css={css({
        position: 'fixed',
        top: theme.space[6],
        right: theme.space[6],
        zIndex: 1200,
        width: 'min(100% - 2rem, 22rem)',
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[2],
        padding: theme.space[4],
        borderRadius: theme.radius.md,
        border: `1px solid ${accent}`,
        backgroundColor: theme.color.background.surface,
        boxShadow: theme.shadow.card,
        animation: `${slideIn} 180ms ease-out`,
        pointerEvents: 'auto'
      })}
    >
      {title !== undefined ? (
        <h2
          css={css({
            margin: 0,
            color: accent,
            fontSize: theme.typography.h3.fontSize,
            fontWeight: theme.typography.h3.fontWeight,
            lineHeight: theme.typography.h3.lineHeight
          })}
        >
          {title}
        </h2>
      ) : null}
      <p
        css={css({
          margin: 0,
          color:
            title !== undefined
              ? theme.color.text.primary
              : accent,
          fontWeight: title !== undefined ? 400 : 600,
          fontSize: theme.typography.body.fontSize,
          lineHeight: theme.typography.body.lineHeight
        })}
      >
        {message}
      </p>
    </div>,
    document.body
  );
}
