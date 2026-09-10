export interface DashboardTotals {
  farms: number;
  hectares: string;
}

export interface FarmsByStateRow {
  state: string;
  farms: number;
}

export interface CropOccurrenceRow {
  crop: string;
  occurrences: number;
}

export interface LandUseTotals {
  agriculturalArea: string;
  vegetationArea: string;
}

export interface DashboardSnapshot {
  totals: DashboardTotals;
  farmsByState: FarmsByStateRow[];
  crops: CropOccurrenceRow[];
  landUse: LandUseTotals;
}

export interface DashboardRepository {
  /**
   * Loads all dashboard aggregates in one consistent read transaction.
   * Farm hectare/land-use sums must not join harvests/crops.
   */
  getSnapshot(): Promise<DashboardSnapshot>;
}

export const DASHBOARD_REPOSITORY = Symbol('DASHBOARD_REPOSITORY');
