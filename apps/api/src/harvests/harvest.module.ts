import { Module } from '@nestjs/common';
import { HarvestService } from './application/harvest.service';
import { HARVEST_REPOSITORY } from './application/harvest.repository';
import { FarmHarvestsController } from './infrastructure/http/farm-harvests.controller';
import { HarvestController } from './infrastructure/http/harvest.controller';
import { PrismaHarvestRepository } from './infrastructure/persistence/prisma-harvest.repository';

@Module({
  controllers: [FarmHarvestsController, HarvestController],
  providers: [
    HarvestService,
    {
      provide: HARVEST_REPOSITORY,
      useClass: PrismaHarvestRepository
    }
  ],
  exports: [HarvestService]
})
export class HarvestModule {}
