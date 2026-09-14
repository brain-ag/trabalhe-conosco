import { z } from 'zod';

export const FREE_TEXT_MAX_LENGTH = 120;

const requiredTrimmed = (message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(FREE_TEXT_MAX_LENGTH, `Use no máximo ${String(FREE_TEXT_MAX_LENGTH)} caracteres.`);

export const harvestFormSchema = z.object({
  label: requiredTrimmed('Informe o rótulo da safra.')
});

export type HarvestFormValues = z.infer<typeof harvestFormSchema>;

export const cropAssociationSchema = z.object({
  name: requiredTrimmed('Informe o nome da cultura.')
});

export type CropAssociationValues = z.infer<typeof cropAssociationSchema>;
