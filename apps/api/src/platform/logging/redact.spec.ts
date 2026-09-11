import { redactDocument, redactSensitive } from './redact';

describe('redactSensitive', () => {
  it('redacts document, cpf, cnpj and secret-like keys', () => {
    expect(
      redactSensitive({
        name: 'Maria',
        document: '39053344705',
        nested: {
          cpf: '11144477735',
          cnpj: '11222333000181',
          DATABASE_URL: 'postgresql://user:pass@localhost:5432/db'
        },
        authorization: 'Bearer secret-token'
      })
    ).toEqual({
      name: 'Maria',
      document: '[REDACTED]',
      nested: {
        cpf: '[REDACTED]',
        cnpj: '[REDACTED]',
        DATABASE_URL: '[REDACTED]'
      },
      authorization: '[REDACTED]'
    });
  });

  it('redacts values inside arrays', () => {
    expect(redactSensitive([{ password: 'x' }, { ok: true }])).toEqual([
      { password: '[REDACTED]' },
      { ok: true }
    ]);
  });
});

describe('redactDocument', () => {
  it('keeps only the last four characters', () => {
    expect(redactDocument('39053344705')).toBe('*******4705');
  });

  it('fully redacts short values', () => {
    expect(redactDocument('1234')).toBe('[REDACTED]');
  });
});
