import axios from 'axios';
import { httpDelete, httpGet, httpPost, httpPut, type PageData } from './request';
import { outboundMock } from '../views/outbound-demo/mock';

// ==================== 真实出库业务类型定义 ====================

export type OutboundOrderStatus =
  | 'PENDING'
  | 'ALLOCATED'
  | 'PICKED'
  | 'SHORT_PICKED'
  | 'PARTIAL_SHIPPED'
  | 'SHIPPED'
  | 'CANCELLED';

export interface OutboundOrderVo {
  id: string;
  orderNo: string;
  orderType?: string;
  orderSource?: string;
  orderSourceNo?: string;
  warehouseId: string;
  warehouseName?: string;
  ownerId: string;
  ownerName?: string;
  consignee?: string;
  contact?: string;
  shippingAddress?: string;
  expectedShipTime?: string;
  actualShipTime?: string;
  totalQuantity?: number;
  totalSku?: number;
  totalAmount?: number;
  waveId?: string;
  waveNo?: string;
  status: OutboundOrderStatus;
  remark?: string;
  createBy?: string;
  createTime?: string;
}

export interface OutboundOrderItemVo {
  id: string;
  skuId: string;
  productCode?: string;
  productName?: string;
  productSpec?: string;
  unit?: string;
  categoryName?: string;
  expectedQuantity: number;
  allocatedQuantity?: number;
  pickedQuantity?: number;
  packedQuantity?: number;
  unitPrice?: number;
  amount?: number;
  batchNumber?: string;
  expiryDate?: string;
  status?: string;
}

export interface OutboundAllocationVo {
  id: string;
  orderItemId?: string;
  skuId: string;
  productCode?: string;
  productName?: string;
  locationCode?: string;
  batchNumber?: string;
  allocatedQuantity: number;
  pickedQuantity?: number;
  inventoryId?: string;
  status?: string;
}

export interface OutboundShipmentItemBriefVo {
  skuId: string;
  productCode?: string;
  productName?: string;
  quantity: number;
}

export interface OutboundShipmentBriefVo {
  id: string;
  shipmentNo: string;
  trackingNo?: string;
  carrierId?: string;
  status: string;
  actualDeparture?: string;
  items?: OutboundShipmentItemBriefVo[];
}

export interface OutboundOrderDetailVo extends OutboundOrderVo {
  items: OutboundOrderItemVo[];
  allocations: OutboundAllocationVo[];
  shipments: OutboundShipmentBriefVo[];
}

export interface OutboundOrderQuery {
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

export interface OutboundOrderItemPayload {
  skuId: string;
  expectedQuantity: number;
  unitPrice?: number;
}

export interface OutboundOrderSavePayload {
  warehouseId: string;
  ownerId: string;
  orderType?: string;
  orderSource?: string;
  orderSourceNo?: string;
  consignee?: string;
  contact?: string;
  shippingAddress?: string;
  expectedShipTime?: string;
  remark?: string;
  items: OutboundOrderItemPayload[];
}

// ==================== 下拉选项类型 ====================

export interface WarehouseOption {
  id: string;
  warehouseCode?: string;
  warehouseName: string;
  status?: string;
}

export interface CargoOwnerOption {
  id: string;
  ownerCode?: string;
  ownerName: string;
  contactPerson?: string;
  contactPhone?: string;
  status?: string;
}

export interface CategoryOption {
  id: string;
  categoryCode?: string;
  categoryName: string;
  parentId?: string;
  status?: string;
}

export interface ProductOption {
  id: string;
  productCode?: string;
  productName: string;
  productSpec?: string;
  unit?: string;
  unitPrice?: number;
  ownerId?: string;
  ownerName?: string;
  categoryId?: string;
  categoryName?: string;
  status?: string;
}

// ==================== 出库单 API ====================

export function listOutboundOrders(params?: OutboundOrderQuery): Promise<PageData<OutboundOrderVo>> {
  return httpGet<PageData<OutboundOrderVo>>('/outbound/orders', params as Record<string, unknown>);
}

export function getOutboundOrderDetail(id: string): Promise<OutboundOrderDetailVo> {
  return httpGet<OutboundOrderDetailVo>(`/outbound/orders/${encodeURIComponent(id)}`);
}

export function createOutboundOrder(data: OutboundOrderSavePayload): Promise<OutboundOrderVo> {
  return httpPost<OutboundOrderVo>('/outbound/orders', data);
}

export function updateOutboundOrder(
  id: string,
  data: OutboundOrderSavePayload,
): Promise<OutboundOrderVo> {
  return httpPut<OutboundOrderVo>(`/outbound/orders/${encodeURIComponent(id)}`, data);
}

export function deleteOutboundOrder(id: string): Promise<void> {
  return httpDelete<void>(`/outbound/orders/${encodeURIComponent(id)}`);
}

export function allocateOutboundOrder(id: string): Promise<OutboundOrderDetailVo> {
  return httpPost<OutboundOrderDetailVo>(`/outbound/orders/${encodeURIComponent(id)}/allocate`);
}

export function cancelOutboundOrder(id: string): Promise<OutboundOrderVo> {
  return httpPost<OutboundOrderVo>(`/outbound/orders/${encodeURIComponent(id)}/cancel`);
}

// ==================== 轻量下拉选项 API ====================

export function listWarehouseOptions(status?: string): Promise<WarehouseOption[]> {
  return httpGet<WarehouseOption[]>('/warehouses/options', status ? { status } : undefined);
}

export function listCargoOwnerOptions(status?: string): Promise<CargoOwnerOption[]> {
  return httpGet<CargoOwnerOption[]>('/cargo-owners/options', status ? { status } : undefined);
}

export function listCategoryOptions(status?: string): Promise<CategoryOption[]> {
  return httpGet<CategoryOption[]>('/categories/options', status ? { status } : undefined);
}

export function listProductOptions(params?: {
  ownerId?: string;
  categoryId?: string;
  keyword?: string;
}): Promise<ProductOption[]> {
  return httpGet<ProductOption[]>('/products/options', params as Record<string, unknown>);
}

// ==================== 旧演示页面兼容导出（供 outbound-demo 保持类型编译通过） ====================

export const useOutboundMock = import.meta.env.VITE_OUTBOUND_USE_MOCK !== 'false';
const legacyRequest = axios.create({
  baseURL: import.meta.env.VITE_OUTBOUND_API_BASE_URL || '/api',
  timeout: 15000,
});

export const outboundStatuses = ['草稿', '待审核', '拣货中', '已发货', '已完成'] as const;
export type OutboundStatus = (typeof outboundStatuses)[number];

export interface OutboundInput {
  owner: string;
  warehouse: string;
  items: number;
  amount: number;
}

export interface OutboundOrder extends OutboundInput {
  id: string;
  no: string;
  status: OutboundStatus;
  time: string;
  wave: string;
}

export interface OutboundDetail extends OutboundOrder {
  products: { sku: string; name: string; quantity: number; bin?: string }[];
  packages: { no: string; carrier: string; tracking: string }[];
}

export interface OutboundQuery {
  pageNo: number;
  pageSize: number;
  keyword?: string;
  owner?: string;
  status?: OutboundStatus;
}

export interface OutboundList {
  records: OutboundOrder[];
  total: number;
}

const legacyPath = '/outbound/orders';
const legacyOrderPath = (id: string) => `${legacyPath}/${encodeURIComponent(id)}`;

export const outboundApi = useOutboundMock
  ? outboundMock
  : {
      list: (params: OutboundQuery) =>
        legacyRequest.get<OutboundList>(legacyPath, { params }).then(({ data }) => data),
      detail: (id: string) =>
        legacyRequest.get<OutboundDetail>(legacyOrderPath(id)).then(({ data }) => data),
      create: (data: OutboundInput) =>
        legacyRequest.post<OutboundOrder>(legacyPath, data).then((response) => response.data),
      update: (id: string, data: OutboundInput) =>
        legacyRequest.put<OutboundOrder>(legacyOrderPath(id), data).then((response) => response.data),
      remove: (id: string) => legacyRequest.delete(legacyOrderPath(id)).then(() => undefined),
      submit: (id: string) =>
        legacyRequest.post<OutboundOrder>(`${legacyOrderPath(id)}/submit`).then(({ data }) => data),
    };
