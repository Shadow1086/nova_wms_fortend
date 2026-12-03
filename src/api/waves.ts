import { httpGet, httpPost, type PageData } from './request';

export type WaveStatus = 'PENDING' | 'PICKING' | 'PICKED' | 'SHORT_PICKED' | 'COMPLETED' | 'CANCELLED';

export interface WaveVo {
  id: string;
  waveNo: string;
  warehouseId: string;
  warehouseName?: string;
  waveRuleId?: string;
  totalOrders?: number;
  totalItems?: number;
  totalSkus?: number;
  pickedQuantity?: number;
  status: WaveStatus | string;
  remark?: string;
  createBy?: string;
  createTime?: string;
}

export interface WaveOrderBriefVo {
  id: string;
  orderNo: string;
  ownerName?: string;
  totalQuantity?: number;
  status: string;
}

export interface WaveSkuSummaryVo {
  id: string;
  skuId: string;
  productCode?: string;
  productName?: string;
  locationCode?: string;
  batchNumber?: string;
  allocatedQuantity: number;
  pickedQuantity?: number;
  shortQuantity?: number;
  status?: string;
}

export interface WaveDetailVo extends WaveVo {
  orders: WaveOrderBriefVo[];
  summaries: WaveSkuSummaryVo[];
}

export interface WaveQuery {
  pageNo?: number;
  pageSize?: number;
  keyword?: string;
  warehouseId?: string;
  status?: string;
}

export interface CreateWavePayload {
  warehouseId: string;
  orderIds: string[];
  waveRuleId?: string;
  remark?: string;
}

export interface PickWaveItemPayload {
  summaryId: string;
  pickedQuantity: number;
  shortReason?: string;
}

export interface PickWavePayload {
  items: PickWaveItemPayload[];
}

export function listWaves(params?: WaveQuery): Promise<PageData<WaveVo>> {
  return httpGet<PageData<WaveVo>>('/waves', params as Record<string, unknown>);
}

export function getWaveDetail(id: string): Promise<WaveDetailVo> {
  return httpGet<WaveDetailVo>(`/waves/${encodeURIComponent(id)}`);
}

export function createWave(data: CreateWavePayload): Promise<WaveVo> {
  return httpPost<WaveVo>('/waves', data);
}

export function pickWave(id: string, data: PickWavePayload): Promise<WaveDetailVo> {
  return httpPost<WaveDetailVo>(`/waves/${encodeURIComponent(id)}/pick`, data);
}
