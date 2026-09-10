import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { FarmModule } from './farms/farm.module';
import { HarvestModule } from './harvests/harvest.module';
import { PrismaModule } from './platform/persistence/prisma.module';
import { ProducerModule } from './producers/producer.module';

@Module({
  imports: [PrismaModule, ProducerModule, FarmModule, HarvestModule],
  controllers: [AppController]
})
export class AppModule {}
