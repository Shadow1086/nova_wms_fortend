import { httpDelete, httpGet, httpPost, httpPut, type PageData } from './request';

export interface InboundOrderItem {
  id?: string;
  productId: string;
  productCode?: string;
  productName?: string;
  productSpec?: string;
  unit?: string;
  categoryName?: string;
  expectedQuantity: number;
  receivedQuantity?: number;
  unitPrice?: number;
  amount?: number;
  remarks?: string;
  status?: string;
}

export interface InboundOrder {
  id: string;
  orderNumber: string;
  orderType?: string;
  sourceNumber?: string;
  warehouseId: string;
  warehouseName?: string;
  ownerId: string;
  ownerName?: string;
  expectedArrivalTime?: string;
  status: string;
  totalExpectedQuantity?: number;
  totalReceivedQuantity?: number;
  totalAmount?: number;
  remarks?: string;
  createBy?: string;
  createTime?: string;
}

export interface InboundOrderDetail extends InboundOrder {
  items: InboundOrderItem[];
}

export interface InboundOrderQuery {
  pageNo?: number;
  pageSize?: number;
  keyword?: string;
  warehouseId?: string;
  ownerId?: string;
  categoryId?: string;
  productName?: string;
  status?: string;
  startTime?: string;
  endTime?: string;
}

export interface InboundOrderPayload {
  warehouseId: string;
  ownerId: string;
  orderType?: string;
  sourceNumber?: string;
  expectedArrivalTime?: string;
  remarks?: string;
  items: {
    productId: string;
    expectedQuantity: number;
    unitPrice?: number;
    remarks?: string;
  }[];
}

export interface InboundConfirmPayload {
  locationCode?: string;
  batchNumber?: string;
  expiryDate?: string;
}

export function listInboundOrdersApi(
  params: InboundOrderQuery,
): Promise<PageData<InboundOrder>> {
  return httpGet<PageData<InboundOrder>>('/inbound/orders', params as Record<string, unknown>);
}

export function getInboundOrderDetailApi(id: string): Promise<InboundOrderDetail> {
  return httpGet<InboundOrderDetail>(`/inbound/orders/${id}`);
}

export function createInboundOrderApi(data: InboundOrderPayload): Promise<InboundOrderDetail> {
  return httpPost<InboundOrderDetail>('/inbound/orders', data);
}

export function updateInboundOrderApi(
  id: string,
  data: InboundOrderPayload,
): Promise<InboundOrderDetail> {
  return httpPut<InboundOrderDetail>(`/inbound/orders/${id}`, data);
}

export function deleteInboundOrderApi(id: string): Promise<void> {
  return httpDelete<void>(`/inbound/orders/${id}`);
}

export function confirmInboundOrderApi(
  id: string,
  data?: InboundConfirmPayload,
): Promise<InboundOrderDetail> {
  return httpPost<InboundOrderDetail>(`/inbound/orders/${id}/confirm`, data ?? {});
}
