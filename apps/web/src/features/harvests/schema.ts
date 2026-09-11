import { z } from 'zod';

const requiredTrimmed = (message: string) =>
  z.string().trim().min(1, message);

export const harvestFormSchema = z.object({
  label: requiredTrimmed('Informe o rótulo da safra.')
});

export type HarvestFormValues = z.infer<typeof harvestFormSchema>;

export const cropAssociationSchema = z.object({
  name: requiredTrimmed('Informe o nome da cultura.')
});

export type CropAssociationValues = z.infer<typeof cropAssociationSchema>;
