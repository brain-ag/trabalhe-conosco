import { ApplicationError } from '../../platform/errors/application.error';

export type DocumentType = 'CPF' | 'CNPJ';

export interface RuralDocument {
  digits: string;
  documentType: DocumentType;
}

const CPF_MASK = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/;
const CNPJ_MASK = /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/;
const DIGITS_ONLY = /^\d+$/;

function assertValidDocumentInput(raw: string): string {
  const trimmed = raw.trim();

  if (DIGITS_ONLY.test(trimmed)) {
    return trimmed;
  }

  if (CPF_MASK.test(trimmed) || CNPJ_MASK.test(trimmed)) {
    return trimmed.replace(/\D/g, '');
  }

  throw new ApplicationError(
    'INVALID_DOCUMENT',
    'Document must contain only digits or a known CPF/CNPJ mask'
  );
}

function allSameDigit(digits: string): boolean {
  return /^(\d)\1+$/.test(digits);
}

function calculateCpfCheckDigit(base: string, factorStart: number): number {
  let sum = 0;
  for (let index = 0; index < base.length; index += 1) {
    sum += Number(base[index]) * (factorStart - index);
  }
  const remainder = (sum * 10) % 11;
  return remainder === 10 ? 0 : remainder;
}

function isValidCpf(digits: string): boolean {
  if (digits.length !== 11 || allSameDigit(digits)) {
    return false;
  }

  const first = calculateCpfCheckDigit(digits.slice(0, 9), 10);
  const second = calculateCpfCheckDigit(digits.slice(0, 10), 11);
  return first === Number(digits[9]) && second === Number(digits[10]);
}

function calculateCnpjCheckDigit(base: string, factors: number[]): number {
  let sum = 0;
  for (let index = 0; index < base.length; index += 1) {
    sum += Number(base[index]) * (factors[index] ?? 0);
  }
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

function isValidCnpj(digits: string): boolean {
  if (digits.length !== 14 || allSameDigit(digits)) {
    return false;
  }

  const firstFactors = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const secondFactors = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const first = calculateCnpjCheckDigit(digits.slice(0, 12), firstFactors);
  const second = calculateCnpjCheckDigit(digits.slice(0, 13), secondFactors);
  return first === Number(digits[12]) && second === Number(digits[13]);
}

export function parseRuralDocument(raw: string): RuralDocument {
  const digits = assertValidDocumentInput(raw);

  if (digits.length === 11) {
    if (!isValidCpf(digits)) {
      throw new ApplicationError('INVALID_DOCUMENT', 'Invalid CPF document');
    }
    return { digits, documentType: 'CPF' };
  }

  if (digits.length === 14) {
    if (!isValidCnpj(digits)) {
      throw new ApplicationError('INVALID_DOCUMENT', 'Invalid CNPJ document');
    }
    return { digits, documentType: 'CNPJ' };
  }

  throw new ApplicationError(
    'INVALID_DOCUMENT',
    'Document must have 11 digits (CPF) or 14 digits (CNPJ)'
  );
}

export function deriveDocumentType(digits: string): DocumentType {
  if (digits.length === 11) {
    return 'CPF';
  }
  if (digits.length === 14) {
    return 'CNPJ';
  }
  throw new ApplicationError('INVALID_DOCUMENT', 'Invalid persisted document length');
}
