import { formatHectaresDisplay } from './format-hectares';

describe('formatHectaresDisplay', () => {
  it('formats zero without inventing fractional digits', () => {
    expect(formatHectaresDisplay('0')).toBe('0 ha');
  });

  it('preserves API fractional precision with pt-BR grouping', () => {
    expect(formatHectaresDisplay('1500.75')).toBe('1.500,75 ha');
    expect(formatHectaresDisplay('97.25')).toBe('97,25 ha');
    expect(formatHectaresDisplay('1000')).toBe('1.000 ha');
  });

  it('falls back to original string when format is unexpected', () => {
    expect(formatHectaresDisplay('n/a')).toBe('n/a ha');
  });
});
