import { css, useTheme } from '@emotion/react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode
} from 'react';
import { Input } from '../atoms/Input';
import { Spinner } from '../atoms/Spinner';
import {
  fetchMunicipalitiesByState,
  filterMunicipalities
} from '../../features/farms/ibge-cities';

export interface CityComboboxProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  stateCode: string;
  maxLength?: number;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
  name?: string;
}

export function CityCombobox({
  id,
  value,
  onChange,
  onBlur,
  stateCode,
  name,
  maxLength,
  ...aria
}: CityComboboxProps) {
  const theme = useTheme();
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const hasState = stateCode.trim().length > 0;
  const suggestions = useMemo(
    () => filterMunicipalities(cities, value, 20),
    [cities, value]
  );

  useEffect(() => {
    if (!hasState) {
      setCities([]);
      setLoading(false);
      setLoadError(null);
      setOpen(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    void fetchMunicipalitiesByState(stateCode)
      .then((names) => {
        if (cancelled) {
          return;
        }
        setCities(names);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setCities([]);
        setLoading(false);
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar sugestões de cidades.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [hasState, stateCode]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (
        rootRef.current !== null &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const selectCity = (city: string) => {
    onChange(city);
    setOpen(false);
    setActiveIndex(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!hasState || loading) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (suggestions.length === 0) {
          return -1;
        }
        return current < suggestions.length - 1 ? current + 1 : 0;
      });
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (suggestions.length === 0) {
          return -1;
        }
        return current > 0 ? current - 1 : suggestions.length - 1;
      });
      return;
    }

    if (event.key === 'Enter' && open && activeIndex >= 0) {
      const selected = suggestions[activeIndex];
      if (selected !== undefined) {
        event.preventDefault();
        selectCity(selected);
      }
      return;
    }

    if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  let status: ReactNode = null;
  if (!hasState) {
    status = null;
  } else if (loading) {
    status = (
      <span
        role="status"
        aria-live="polite"
        css={css({
          display: 'inline-flex',
          alignItems: 'center',
          gap: theme.space[2],
          color: theme.color.text.secondary,
          fontSize: theme.typography.small.fontSize
        })}
      >
        <Spinner size="sm" />
        Carregando cidades…
      </span>
    );
  } else if (loadError !== null) {
    status = (
      <span
        role="status"
        css={css({
          color: theme.color.text.secondary,
          fontSize: theme.typography.small.fontSize
        })}
      >
        Não foi possível carregar sugestões. Digite a cidade manualmente.
      </span>
    );
  }

  return (
    <div
      ref={rootRef}
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[2],
        position: 'relative'
      })}
    >
      <Input
        id={id}
        name={name}
        value={value}
        disabled={!hasState}
        autoComplete="off"
        maxLength={maxLength}
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          activeIndex >= 0 ? `${listboxId}-option-${String(activeIndex)}` : undefined
        }
        {...aria}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          if (hasState && !loading) {
            setOpen(true);
          }
        }}
        onBlur={() => {
          onBlur?.();
          window.setTimeout(() => {
            setOpen(false);
            setActiveIndex(-1);
          }, 120);
        }}
        onKeyDown={onKeyDown}
      />

      {status}

      {open && hasState && !loading && suggestions.length > 0 ? (
        <ul
          id={listboxId}
          role="listbox"
          css={css({
            listStyle: 'none',
            margin: 0,
            padding: theme.space[1],
            position: 'absolute',
            top: '44px',
            left: 0,
            right: 0,
            zIndex: 20,
            maxHeight: '240px',
            overflowY: 'auto',
            borderRadius: theme.radius.sm,
            border: `1px solid ${theme.color.border.default}`,
            backgroundColor: theme.color.background.surface,
            boxShadow: theme.shadow.card
          })}
        >
          {suggestions.map((city, index) => {
            const active = index === activeIndex;
            return (
              <li
                key={city}
                id={`${listboxId}-option-${String(index)}`}
                role="option"
                aria-selected={active}
                css={css({
                  padding: `${theme.space[2]} ${theme.space[3]}`,
                  borderRadius: theme.radius.sm,
                  cursor: 'pointer',
                  backgroundColor: active
                    ? theme.color.brand.accent
                    : 'transparent',
                  color: active
                    ? theme.color.background.surface
                    : theme.color.text.primary,
                  '&:hover': {
                    backgroundColor: theme.color.brand.primary,
                    color: theme.color.background.surface
                  }
                })}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectCity(city);
                }}
              >
                {city}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
