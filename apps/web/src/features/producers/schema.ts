import { z } from 'zod';
import { normalizeDocumentDigits } from './document';

export const producerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do produtor.'),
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
