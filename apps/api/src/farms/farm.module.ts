import { Module } from '@nestjs/common';
import { FarmService } from './application/farm.service';
import { FARM_REPOSITORY } from './application/farm.repository';
import { FarmsController } from './infrastructure/http/farms.controller';
import { ProducerFarmsController } from './infrastructure/http/producer-farms.controller';
import { PrismaFarmRepository } from './infrastructure/persistence/prisma-farm.repository';

@Module({
  controllers: [ProducerFarmsController, FarmsController],
  providers: [
    FarmService,
    {
      provide: FARM_REPOSITORY,
      useClass: PrismaFarmRepository
    }
  ],
  exports: [FarmService]
})
export class FarmModule {}
