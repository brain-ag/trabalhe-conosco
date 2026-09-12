import { css, useTheme } from '@emotion/react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { IconButton, MoreVerticalIcon } from '../atoms/IconButton';

export interface ActionMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'danger';
}

export interface ActionMenuProps {
  label: string;
  items: ActionMenuItem[];
  trigger?: ReactNode;
}

export function ActionMenu({ label, items, trigger }: ActionMenuProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        rootRef.current !== null &&
        event.target instanceof Node &&
        !rootRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      css={css({
        position: 'relative',
        flexShrink: 0
      })}
    >
      <IconButton
        type="button"
        variant="ghost"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          setOpen((current) => !current);
        }}
      >
        {trigger ?? <MoreVerticalIcon />}
      </IconButton>

      {open ? (
        <ul
          id={menuId}
          role="menu"
          aria-label={label}
          css={css({
            position: 'absolute',
            top: 'calc(100% + 4px)',
            right: 0,
            zIndex: 20,
            margin: 0,
            padding: theme.space[1],
            listStyle: 'none',
            minWidth: '12rem',
            borderRadius: theme.radius.sm,
            border: `1px solid ${theme.color.border.default}`,
            backgroundColor: theme.color.background.surface,
            boxShadow: theme.shadow.card
          })}
        >
          {items.map((item) => (
            <li key={item.id} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                css={css({
                  appearance: 'none',
                  width: '100%',
                  display: 'block',
                  textAlign: 'left',
                  border: 'none',
                  background: 'transparent',
                  borderRadius: theme.radius.sm,
                  padding: `${theme.space[2]} ${theme.space[3]}`,
                  minHeight: '44px',
                  cursor: 'pointer',
                  fontFamily: theme.typography.fontFamily,
                  fontSize: theme.typography.body.fontSize,
                  fontWeight: 500,
                  color:
                    item.tone === 'danger'
                      ? theme.color.danger
                      : theme.color.text.primary,
                  '&:hover': {
                    backgroundColor: theme.color.background.canvas
                  }
                })}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
