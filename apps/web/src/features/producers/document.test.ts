import {
  describeProducerDocument,
  formatDocumentForDisplay,
  normalizeDocumentDigits
} from './document';

describe('producer document helpers', () => {
  it('normalizes digits from masked input', () => {
    expect(normalizeDocumentDigits('390.533.447-05')).toBe('39053344705');
  });

  it('formats CPF and CNPJ for display', () => {
    expect(formatDocumentForDisplay('39053344705', 'CPF')).toBe('390.533.447-05');
    expect(formatDocumentForDisplay('11222333000181', 'CNPJ')).toBe(
      '11.222.333/0001-81'
    );
  });

  it('describes producer document with type label', () => {
    expect(describeProducerDocument('39053344705', 'CPF')).toBe(
      'CPF 390.533.447-05'
    );
  });
});
