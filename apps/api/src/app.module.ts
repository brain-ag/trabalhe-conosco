import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { DashboardModule } from './dashboard/dashboard.module';
import { FarmModule } from './farms/farm.module';
import { HarvestModule } from './harvests/harvest.module';
import { HealthModule } from './platform/health/health.module';
import { PrismaModule } from './platform/persistence/prisma.module';
import { ProducerModule } from './producers/producer.module';

@Module({
  imports: [
    PrismaModule,
    HealthModule,
    ProducerModule,
    FarmModule,
    HarvestModule,
    DashboardModule
  ],
  controllers: [AppController]
})
export class AppModule {}
