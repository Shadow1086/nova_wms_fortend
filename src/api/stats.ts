import { httpGet } from './request';

export type StatsDimension = 'MONTH' | 'QUARTER' | 'YEAR' | 'CATEGORY' | 'PRODUCT';

export interface StatsQuery {
  dimension: StatsDimension;
  warehouseId?: string;
  ownerId?: string;
  categoryId?: string;
  productName?: string;
  startDate?: string;
  endDate?: string;
}

export interface StatsRow {
  label: string;
  code?: string;
  quantity: number;
  amount: number;
  orderCount: number;
}

export interface StatsResponse {
  totalQuantity: number;
  totalAmount: number;
  orderCount: number;
  rows: StatsRow[];
}

export interface MonthlyTrendItem {
  month: string;
  inboundQty: number;
  inboundAmount: number;
  outboundQty: number;
  outboundAmount: number;
}

export interface OverviewWarningItem {
  productName: string;
  productCode: string;
  warehouseName?: string;
  locationCode?: string;
  batchNumber?: string;
  availableQuantity: number;
  expiryDate?: string;
  warningTag: 'EXPIRED' | 'EXPIRING' | 'LOW_STOCK' | string;
}

export interface OverviewStats {
  totalSkuCount: number;
  totalStockQuantity: number;
  totalAvailableQuantity: number;
  totalInventoryAmount: number;
  lowStockCount: number;
  expiringCount: number;
  expiredCount: number;
  totalInboundAmount: number;
  totalOutboundAmount: number;
  pendingOutboundCount: number;
  monthlyTrend: MonthlyTrendItem[];
  warningList: OverviewWarningItem[];
}

export function getOverviewStatsApi(): Promise<OverviewStats> {
  return httpGet<OverviewStats>('/stats/overview');
}

export function getInboundStatsApi(params: StatsQuery): Promise<StatsResponse> {
  return httpGet<StatsResponse>('/stats/inbound', params as unknown as Record<string, unknown>);
}

export function getOutboundStatsApi(params: StatsQuery): Promise<StatsResponse> {
  return httpGet<StatsResponse>('/stats/outbound', params as unknown as Record<string, unknown>);
}
