import { Module } from '@nestjs/common';
import { DASHBOARD_REPOSITORY } from './application/dashboard.repository';
import { DashboardService } from './application/dashboard.service';
import { DashboardController } from './infrastructure/http/dashboard.controller';
import { PrismaDashboardRepository } from './infrastructure/persistence/prisma-dashboard.repository';

@Module({
  controllers: [DashboardController],
  providers: [
    DashboardService,
    {
      provide: DASHBOARD_REPOSITORY,
      useClass: PrismaDashboardRepository
    }
  ]
})
export class DashboardModule {}
