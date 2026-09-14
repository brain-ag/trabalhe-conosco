import { formatHectaresDisplay } from './format-hectares';

describe('formatHectaresDisplay', () => {
  it('formats zero without inventing fractional digits', () => {
    expect(formatHectaresDisplay('0')).toBe('0 ha');
  });

  it('formats with pt-BR grouping and at most 2 fractional digits', () => {
    expect(formatHectaresDisplay('1500.75')).toBe('1.500,75 ha');
    expect(formatHectaresDisplay('97.25')).toBe('97,25 ha');
    expect(formatHectaresDisplay('1000')).toBe('1.000 ha');
    expect(formatHectaresDisplay('100.5')).toBe('100,5 ha');
  });

  it('rounds long fractional tails to 2 decimal places', () => {
    expect(formatHectaresDisplay('1250.52345123412')).toBe('1.250,52 ha');
    expect(formatHectaresDisplay('200.2012232412')).toBe('200,2 ha');
    expect(formatHectaresDisplay('0.0899067497946')).toBe('0,09 ha');
    expect(formatHectaresDisplay('1.005')).toBe('1,01 ha');
  });

  it('falls back to original string when format is unexpected', () => {
    expect(formatHectaresDisplay('n/a')).toBe('n/a ha');
  });
});
