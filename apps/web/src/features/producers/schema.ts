import { z } from 'zod';
import { normalizeDocumentDigits } from './document';

export const FREE_TEXT_MAX_LENGTH = 120;

export const producerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do produtor.')
    .max(
      FREE_TEXT_MAX_LENGTH,
      `Use no máximo ${String(FREE_TEXT_MAX_LENGTH)} caracteres.`
    ),
  document: z
    .string()
    .trim()
    .min(1, 'Informe o CPF ou CNPJ.')
    .refine((value) => {
      const digits = normalizeDocumentDigits(value);
      return digits.length === 11 || digits.length === 14;
    }, 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).')
});

export type ProducerFormValues = z.infer<typeof producerFormSchema>;
