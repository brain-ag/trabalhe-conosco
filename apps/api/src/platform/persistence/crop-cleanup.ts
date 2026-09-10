import { Prisma } from '@prisma/client';

export type PersistenceTx = Prisma.TransactionClient;

export async function lockCropRowsByIds(
  tx: PersistenceTx,
  cropIds: string[]
): Promise<void> {
  const uniqueIds = [...new Set(cropIds)];
  if (uniqueIds.length === 0) {
    return;
  }

  await tx.$queryRaw`
    SELECT id
    FROM crops
    WHERE id IN (${Prisma.join(uniqueIds)})
    FOR UPDATE
  `;
}

export async function lockCropRowByNormalizedName(
  tx: PersistenceTx,
  normalizedName: string
): Promise<{ id: string } | null> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id
    FROM crops
    WHERE normalized_name = ${normalizedName}
    FOR UPDATE
  `;
  return rows[0] ?? null;
}

/**
 * Deletes crops that have zero remaining harvest_crops associations.
 * Must run inside the same transaction that removed the candidate links,
 * after those links are deleted and while candidate crop rows are locked.
 */
export async function deleteOrphanCrops(
  tx: PersistenceTx,
  cropIds: string[]
): Promise<void> {
  const uniqueIds = [...new Set(cropIds)];
  for (const cropId of uniqueIds) {
    const remaining = await tx.harvestCrop.count({ where: { cropId } });
    if (remaining === 0) {
      await tx.crop.deleteMany({ where: { id: cropId } });
    }
  }
}

/**
 * Explicit harvest subtree cleanup (no DB cascades):
 * 1) lock candidate crop rows
 * 2) delete harvest_crops for the harvests
 * 3) delete harvests
 * 4) delete orphan crops that no longer have associations
 *
 * Farm/producer row deletion happens in the caller transaction after this
 * helper returns. Crop FKs do not reference farm/producer, so orphan cleanup
 * here is equivalent to cleaning after the parent row delete within one tx.
 */
export async function removeHarvestsWithCropCleanup(
  tx: PersistenceTx,
  harvestIds: string[]
): Promise<void> {
  if (harvestIds.length === 0) {
    return;
  }

  const links = await tx.harvestCrop.findMany({
    where: { harvestId: { in: harvestIds } },
    select: { cropId: true }
  });
  const cropIds = links.map((link) => link.cropId);

  await lockCropRowsByIds(tx, cropIds);
  await tx.harvestCrop.deleteMany({ where: { harvestId: { in: harvestIds } } });
  await tx.harvest.deleteMany({ where: { id: { in: harvestIds } } });
  await deleteOrphanCrops(tx, cropIds);
}
