import { httpDelete, httpGet, httpPost, httpPut, type PageData } from './request';

export interface OptionItem {
  id: number | string;
  code?: string;
  name?: string;
  label?: string;
  value?: number | string;
  warehouseCode?: string;
  warehouseName?: string;
  categoryCode?: string;
  categoryName?: string;
  ownerCode?: string;
  ownerName?: string;
  productCode?: string;
  productName?: string;
  productSpec?: string;
  unit?: string;
  unitPrice?: number;
}

// ==================== 仓库管理 ====================
export interface WarehouseItem {
  id: string;
  warehouseCode: string;
  warehouseName: string;
  warehouseAttr?: string;
  status: string;
  createBy?: string;
  createTime?: string;
}

export interface WarehousePayload {
  warehouseCode: string;
  warehouseName: string;
  warehouseAttr?: string;
  status?: string;
}

export interface BasicPageQuery {
  pageNo?: number;
  pageSize?: number;
  keyword?: string;
  status?: string;
}

export function listWarehousesApi(params: BasicPageQuery): Promise<PageData<WarehouseItem>> {
  return httpGet<PageData<WarehouseItem>>('/warehouses', params as Record<string, unknown>);
}

export function getWarehouseOptionsApi(): Promise<WarehouseItem[]> {
  return httpGet<WarehouseItem[]>('/warehouses/options');
}

export function createWarehouseApi(data: WarehousePayload): Promise<WarehouseItem> {
  return httpPost<WarehouseItem>('/warehouses', data);
}

export function updateWarehouseApi(id: string, data: WarehousePayload): Promise<WarehouseItem> {
  return httpPut<WarehouseItem>(`/warehouses/${id}`, data);
}

export function deleteWarehouseApi(id: string): Promise<void> {
  return httpDelete<void>(`/warehouses/${id}`);
}

// ==================== 物资类别 ====================
export interface CategoryItem {
  id: string;
  categoryCode: string;
  categoryName: string;
  parentId?: string;
  status: string;
  hasChild?: string;
}

export interface CategoryPayload {
  categoryCode: string;
  categoryName: string;
  parentId?: string;
  status?: string;
}

export function listCategoriesApi(params: BasicPageQuery): Promise<PageData<CategoryItem>> {
  return httpGet<PageData<CategoryItem>>('/categories', params as Record<string, unknown>);
}

export function getCategoryOptionsApi(): Promise<CategoryItem[]> {
  return httpGet<CategoryItem[]>('/categories/options');
}

export function createCategoryApi(data: CategoryPayload): Promise<CategoryItem> {
  return httpPost<CategoryItem>('/categories', data);
}

export function updateCategoryApi(id: string, data: CategoryPayload): Promise<CategoryItem> {
  return httpPut<CategoryItem>(`/categories/${id}`, data);
}

export function deleteCategoryApi(id: string): Promise<void> {
  return httpDelete<void>(`/categories/${id}`);
}

// ==================== 物资管理 ====================
export interface ProductItem {
  id: string;
  productName: string;
  productCode: string;
  productBarcode?: string;
  ownerId?: string;
  ownerName?: string;
  categoryId?: string;
  categoryName?: string;
  unit?: string;
  unitPrice?: number;
  productSpec?: string;
  productBrand?: string;
  packagingSpec?: string;
  shelfLife?: number;
  maintenanceCycle?: number;
  isExpiryControlled?: string;
  status: string;
  width?: number;
  length?: number;
  height?: number;
  volume?: number;
  grossWeight?: number;
  netWeight?: number;
}

export interface ProductQuery extends BasicPageQuery {
  categoryId?: string;
  ownerId?: string;
}

export interface ProductPayload {
  productName: string;
  productCode: string;
  productBarcode?: string;
  ownerId?: string;
  categoryId?: string;
  unit?: string;
  unitPrice?: number;
  productSpec?: string;
  productBrand?: string;
  packagingSpec?: string;
  shelfLife?: number;
  maintenanceCycle?: number;
  isExpiryControlled?: string;
  status?: string;
}

export function listProductsApi(params: ProductQuery): Promise<PageData<ProductItem>> {
  return httpGet<PageData<ProductItem>>('/products', params as Record<string, unknown>);
}

export function getProductOptionsApi(params?: {
  ownerId?: string;
  categoryId?: string;
  keyword?: string;
}): Promise<ProductItem[]> {
  return httpGet<ProductItem[]>('/products/options', params as Record<string, unknown>);
}

export function createProductApi(data: ProductPayload): Promise<ProductItem> {
  return httpPost<ProductItem>('/products', data);
}

export function updateProductApi(id: string, data: ProductPayload): Promise<ProductItem> {
  return httpPut<ProductItem>(`/products/${id}`, data);
}

export function deleteProductApi(id: string): Promise<void> {
  return httpDelete<void>(`/products/${id}`);
}

// ==================== 货主管理 ====================
export interface CargoOwnerItem {
  id: string;
  ownerCode: string;
  ownerName: string;
  contactPerson?: string;
  contactPhone?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  country?: string;
  legalPerson?: string;
  licenseValidDate?: string;
  remarks?: string;
  status: string;
  createBy?: string;
  createTime?: string;
}

export interface CargoOwnerPayload {
  ownerCode: string;
  ownerName: string;
  contactPerson?: string;
  contactPhone?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  country?: string;
  legalPerson?: string;
  licenseValidDate?: string;
  remarks?: string;
  status?: string;
}

export function listCargoOwnersApi(params: BasicPageQuery): Promise<PageData<CargoOwnerItem>> {
  return httpGet<PageData<CargoOwnerItem>>('/cargo-owners', params as Record<string, unknown>);
}

export function getCargoOwnerOptionsApi(): Promise<CargoOwnerItem[]> {
  return httpGet<CargoOwnerItem[]>('/cargo-owners/options');
}

export function createCargoOwnerApi(data: CargoOwnerPayload): Promise<CargoOwnerItem> {
  return httpPost<CargoOwnerItem>('/cargo-owners', data);
}

export function updateCargoOwnerApi(id: string, data: CargoOwnerPayload): Promise<CargoOwnerItem> {
  return httpPut<CargoOwnerItem>(`/cargo-owners/${id}`, data);
}

export function deleteCargoOwnerApi(id: string): Promise<void> {
  return httpDelete<void>(`/cargo-owners/${id}`);
}
