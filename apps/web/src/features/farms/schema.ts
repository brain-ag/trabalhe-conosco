import { z } from 'zod';
import { isBrazilianStateCode } from './brazilian-states';
import {
  buildAreaAllocationErrorMessage,
  isAreaAllocationExceeded,
  isFiniteNonNegativeDecimalString
} from './decimal-area';

export const AREA_ALLOCATION_MESSAGE =
  'A soma de área agricultável e vegetação não pode ultrapassar a área total.';

export const FREE_TEXT_MAX_LENGTH = 120;

const requiredTrimmed = (message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(FREE_TEXT_MAX_LENGTH, `Use no máximo ${String(FREE_TEXT_MAX_LENGTH)} caracteres.`);

const areaField = z
  .string()
  .trim()
  .min(1, 'Informe a área em hectares.')
  .refine(
    (value) => isFiniteNonNegativeDecimalString(value),
    'Use um decimal não negativo com ponto e no máximo 2 casas (ex.: 1250.50). Vírgula não é aceita.'
  );

export const farmFormSchema = z
  .object({
    name: requiredTrimmed('Informe o nome da fazenda.'),
    city: requiredTrimmed('Informe a cidade.'),
    state: z
      .string()
      .refine((value) => isBrazilianStateCode(value), {
        message: 'Selecione um estado.'
      }),
    totalArea: areaField,
    agriculturalArea: areaField,
    vegetationArea: areaField
  })
  .superRefine((values, ctx) => {
    const exceeded = isAreaAllocationExceeded(
      values.totalArea,
      values.agriculturalArea,
      values.vegetationArea
    );

    if (exceeded === true) {
      const message =
        buildAreaAllocationErrorMessage(
          values.totalArea,
          values.agriculturalArea,
          values.vegetationArea
        ) ?? AREA_ALLOCATION_MESSAGE;

      // Single path so the message is not repeated under every area field.
      ctx.addIssue({
        code: 'custom',
        path: ['agriculturalArea'],
        message
      });
    }
  });

export type FarmFormValues = z.input<typeof farmFormSchema>;
export type FarmFormValidatedValues = z.output<typeof farmFormSchema>;

export function isAreaAllocationFieldError(message: string | undefined): boolean {
  if (message === undefined) {
    return false;
  }

  return (
    message === AREA_ALLOCATION_MESSAGE ||
    message.startsWith('As áreas excedem a área total') ||
    message.includes('ultrapassa a área total')
  );
}
