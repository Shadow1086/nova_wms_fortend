import { httpGet, type PageData } from './request';

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  productBarcode?: string;
  unit?: string;
  unitPrice?: number;
  categoryId?: string;
  categoryName?: string;
  warehouseId?: string;
  warehouseName?: string;
  ownerId?: string;
  ownerName?: string;
  locationCode?: string;
  containerCode?: string;
  batchNumber?: string;
  stockQuantity: number;
  allocatedQuantity: number;
  availableQuantity: number;
  stockInTime?: string;
  expiryDate?: string;
  isSellable?: string;
  warningTag?: 'EXPIRED' | 'EXPIRING' | 'LOW_STOCK' | 'NORMAL' | string;
}

export interface InventoryQuery {
  pageNo?: number;
  pageSize?: number;
  warehouseId?: string;
  ownerId?: string;
  categoryId?: string;
  keyword?: string;
  warningType?: '' | 'LOW_STOCK' | 'EXPIRING' | 'EXPIRED';
}

export interface InventoryTransItem {
  id: string;
  productId: string;
  productName?: string;
  productCode?: string;
  locationCode?: string;
  containerCode?: string;
  changeQuantity: number;
  transactionType: string;
  referenceNumber?: string;
  batchNumber?: string;
  remarks?: string;
  transactionTime?: string;
  createBy?: string;
}

export interface InventoryTransQuery {
  pageNo?: number;
  pageSize?: number;
  referenceNumber?: string;
  productId?: string;
  keyword?: string;
  transactionType?: string;
  batchNumber?: string;
  locationCode?: string;
  startTime?: string;
  endTime?: string;
}

export function listInventoryApi(params: InventoryQuery): Promise<PageData<InventoryItem>> {
  return httpGet<PageData<InventoryItem>>('/inventory', params as Record<string, unknown>);
}

export function listInventoryTransApi(
  params: InventoryTransQuery,
): Promise<PageData<InventoryTransItem>> {
  return httpGet<PageData<InventoryTransItem>>('/inventory-trans', params as Record<string, unknown>);
}
