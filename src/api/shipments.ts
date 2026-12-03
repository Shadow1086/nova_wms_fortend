import { httpGet, httpPost, type PageData } from './request';

export type ShipmentStatus = 'PACKED' | 'SHIPPED' | 'CANCELLED';

export interface ShipmentItemVo {
  skuId: string;
  productCode?: string;
  productName?: string;
  quantity: number;
}

export interface ShipmentVo {
  id: string;
  shipmentNo: string;
  orderId: string;
  orderNo?: string;
  waveId?: string;
  shipmentType?: string;
  carrierId?: string;
  trackingNo?: string;
  packageCount?: number;
  toAddress?: string;
  contact?: string;
  actualDeparture?: string;
  status: ShipmentStatus | string;
  packerId?: string;
  shipperId?: string;
  createTime?: string;
  items?: ShipmentItemVo[];
}

export interface ShipmentQuery {
  pageNo?: number;
  pageSize?: number;
  keyword?: string;
  orderId?: string;
  status?: string;
}

export interface CreateShipmentItemPayload {
  orderItemId: string;
  skuId: string;
  quantity: number;
}

export interface CreateShipmentPayload {
  orderId: string;
  carrierId?: string;
  trackingNo?: string;
  shipmentType?: string;
  toAddress?: string;
  contact?: string;
  items: CreateShipmentItemPayload[];
}

export function listShipments(params?: ShipmentQuery): Promise<PageData<ShipmentVo>> {
  return httpGet<PageData<ShipmentVo>>('/shipments', params as Record<string, unknown>);
}

export function createShipment(data: CreateShipmentPayload): Promise<ShipmentVo> {
  return httpPost<ShipmentVo>('/shipments', data);
}

export function handoverShipment(id: string): Promise<ShipmentVo> {
  return httpPost<ShipmentVo>(`/shipments/${encodeURIComponent(id)}/handover`);
}
