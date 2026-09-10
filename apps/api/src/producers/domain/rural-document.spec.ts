import {
  deriveDocumentType,
  parseRuralDocument
} from './rural-document';
import { ApplicationError } from '../../platform/errors/application.error';

describe('rural-document', () => {
  it('normalizes masked CPF and derives document type', () => {
    const parsed = parseRuralDocument('390.533.447-05');
    expect(parsed).toEqual({ digits: '39053344705', documentType: 'CPF' });
    expect(deriveDocumentType(parsed.digits)).toBe('CPF');
  });

  it('accepts digit-only CPF and CNPJ', () => {
    expect(parseRuralDocument('39053344705').documentType).toBe('CPF');
    expect(parseRuralDocument('11222333000181').documentType).toBe('CNPJ');
  });

  it('normalizes masked CNPJ', () => {
    expect(parseRuralDocument('11.222.333/0001-81')).toEqual({
      digits: '11222333000181',
      documentType: 'CNPJ'
    });
  });

  it('rejects invalid CPF algorithm and repeated sequences', () => {
    expect(() => parseRuralDocument('111.444.777-05')).toThrow(ApplicationError);
    expect(() => parseRuralDocument('00000000000')).toThrow(ApplicationError);
  });

  it('rejects invalid CNPJ algorithm', () => {
    expect(() => parseRuralDocument('11.222.333/0001-82')).toThrow(ApplicationError);
  });

  it('rejects unexpected symbols before unmasking', () => {
    expect(() => parseRuralDocument('39053344705a')).toThrow(ApplicationError);
    expect(() => parseRuralDocument('390.533.447/05')).toThrow(ApplicationError);
  });

  it('rejects wrong lengths', () => {
    expect(() => parseRuralDocument('1234567890')).toThrow(ApplicationError);
  });
});
