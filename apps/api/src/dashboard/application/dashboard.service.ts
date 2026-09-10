import { Inject, Injectable } from '@nestjs/common';
import {
  DASHBOARD_REPOSITORY,
  DashboardRepository,
  DashboardSnapshot
} from './dashboard.repository';

@Injectable()
export class DashboardService {
  constructor(
    @Inject(DASHBOARD_REPOSITORY)
    private readonly dashboard: DashboardRepository
  ) {}

  getDashboard(): Promise<DashboardSnapshot> {
    return this.dashboard.getSnapshot();
  }
}
