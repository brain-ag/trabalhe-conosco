import { isCorsOriginAllowed, resolveCorsOrigins } from './create-app';

describe('resolveCorsOrigins', () => {
  it('defaults to localhost and 127.0.0.1 Vite origins when unset', () => {
    expect(resolveCorsOrigins(undefined)).toEqual([
      'http://localhost:5173',
      'http://127.0.0.1:5173'
    ]);
  });

  it('defaults when the value is blank', () => {
    expect(resolveCorsOrigins('  ,  ')).toEqual([
      'http://localhost:5173',
      'http://127.0.0.1:5173'
    ]);
  });

  it('returns a single configured origin as a one-element list', () => {
    expect(resolveCorsOrigins('https://app.example.com')).toEqual([
      'https://app.example.com'
    ]);
  });

  it('parses a comma-separated allow-list', () => {
    expect(
      resolveCorsOrigins(
        'http://localhost:5173, http://127.0.0.1:5173, https://app.example.com'
      )
    ).toEqual([
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'https://app.example.com'
    ]);
  });
});

describe('isCorsOriginAllowed', () => {
  const defaults = [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ];

  it('allows missing Origin (non-browser / same-origin tooling)', () => {
    expect(isCorsOriginAllowed(undefined, defaults, 'development')).toBe(true);
  });

  it('allows configured origins', () => {
    expect(
      isCorsOriginAllowed('http://localhost:5173', defaults, 'development')
    ).toBe(true);
  });

  it('allows private Vite Network origins in non-production', () => {
    expect(
      isCorsOriginAllowed(
        'http://172.26.168.253:5173',
        defaults,
        'development'
      )
    ).toBe(true);
    expect(
      isCorsOriginAllowed('http://192.168.1.10:5173', defaults, 'development')
    ).toBe(true);
  });

  it('rejects private Vite Network origins in production', () => {
    expect(
      isCorsOriginAllowed(
        'http://172.26.168.253:5173',
        defaults,
        'production'
      )
    ).toBe(false);
  });

  it('rejects unrelated origins', () => {
    expect(
      isCorsOriginAllowed('https://evil.example', defaults, 'development')
    ).toBe(false);
  });
});
