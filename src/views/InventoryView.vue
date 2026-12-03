<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>库存查询</h1>
        <p>实时查询各仓库物资在库、已分配与可用数量，支持低库存及效期预警筛选</p>
      </div>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-select v-model="query.warehouseId" clearable placeholder="全部仓库" style="width: 145px">
            <el-option v-for="w in warehouseOptions" :key="w.id" :label="w.warehouseName" :value="w.id" />
          </el-select>
          <el-select v-model="query.ownerId" clearable placeholder="全部货主" style="width: 145px">
            <el-option v-for="o in ownerOptions" :key="o.id" :label="o.ownerName" :value="o.id" />
          </el-select>
          <el-select v-model="query.categoryId" clearable placeholder="全部物资类别" style="width: 150px">
            <el-option v-for="c in categoryOptions" :key="c.id" :label="c.categoryName" :value="c.id" />
          </el-select>
          <el-select v-model="query.warningType" clearable placeholder="全部预警状态" style="width: 145px">
            <el-option label="低库存预警" value="LOW_STOCK" />
            <el-option label="临期预警" value="EXPIRING" />
            <el-option label="已过期" value="EXPIRED" />
          </el-select>
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="物资名称 / 编码 / 库位 / 批次"
            style="width: 220px"
          />
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="records" stripe>
        <el-table-column prop="productCode" label="物资编码" min-width="115" />
        <el-table-column prop="productName" label="物资名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="类别" min-width="100">
          <template #default="{ row }">{{ row.categoryName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="warehouseName" label="仓库" min-width="110" />
        <el-table-column prop="ownerName" label="货主" min-width="110" />
        <el-table-column prop="locationCode" label="库位" width="105" />
        <el-table-column prop="batchNumber" label="批次号" min-width="110" />
        <el-table-column prop="stockQuantity" label="在库" width="80" align="right" />
        <el-table-column prop="allocatedQuantity" label="已分配" width="80" align="right" />
        <el-table-column prop="availableQuantity" label="可用" width="80" align="right">
          <template #default="{ row }">
            <strong :style="{ color: Number(row.availableQuantity) <= 20 ? '#dc2626' : '#182334' }">
              {{ row.availableQuantity }}
            </strong>
          </template>
        </el-table-column>
        <el-table-column label="单价 (元)" width="96" align="right">
          <template #default="{ row }">{{ Number(row.unitPrice || 0).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="expiryDate" label="有效期" width="110">
          <template #default="{ row }">{{ row.expiryDate || '-' }}</template>
        </el-table-column>
        <el-table-column label="预警状态" width="96" fixed="right">
          <template #default="{ row }">
            <el-tag :type="warningType(row.warningTag)" effect="light">
              {{ warningLabel(row.warningTag) }}
            </el-tag>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无匹配的库存记录" :image-size="72" />
        </template>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="query.pageNo"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadList"
        />
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import {
  getCargoOwnerOptionsApi,
  getCategoryOptionsApi,
  getWarehouseOptionsApi,
  type CargoOwnerItem,
  type CategoryItem,
  type WarehouseItem,
} from '../api/basic';
import { listInventoryApi, type InventoryItem } from '../api/inventory';

const loading = ref(false);
const records = ref<InventoryItem[]>([]);
const total = ref(0);

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  warehouseId: '',
  ownerId: '',
  categoryId: '',
  warningType: '' as '' | 'LOW_STOCK' | 'EXPIRING' | 'EXPIRED',
  keyword: '',
});

const warehouseOptions = ref<WarehouseItem[]>([]);
const ownerOptions = ref<CargoOwnerItem[]>([]);
const categoryOptions = ref<CategoryItem[]>([]);

function warningType(tag?: string): 'danger' | 'warning' | 'success' {
  if (tag === 'EXPIRED' || tag === 'LOW_STOCK') return 'danger';
  if (tag === 'EXPIRING') return 'warning';
  return 'success';
}

function warningLabel(tag?: string): string {
  if (tag === 'EXPIRED') return '已过期';
  if (tag === 'EXPIRING') return '临期';
  if (tag === 'LOW_STOCK') return '低库存';
  return '正常';
}

async function loadOptions(): Promise<void> {
  const [warehouses, owners, categories] = await Promise.all([
    getWarehouseOptionsApi().catch(() => []),
    getCargoOwnerOptionsApi().catch(() => []),
    getCategoryOptionsApi().catch(() => []),
  ]);
  warehouseOptions.value = warehouses;
  ownerOptions.value = owners;
  categoryOptions.value = categories;
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listInventoryApi({
      pageNo: query.pageNo,
      pageSize: query.pageSize,
      warehouseId: query.warehouseId || undefined,
      ownerId: query.ownerId || undefined,
      categoryId: query.categoryId || undefined,
      warningType: query.warningType || undefined,
      keyword: query.keyword || undefined,
    });
    records.value = res.records || [];
    total.value = Number(res.total) || 0;
  } catch {
    // 拦截器已提示
  } finally {
    loading.value = false;
  }
}

function handleSearch(): void {
  query.pageNo = 1;
  loadList();
}

function resetQuery(): void {
  query.pageNo = 1;
  query.warehouseId = '';
  query.ownerId = '';
  query.categoryId = '';
  query.warningType = '';
  query.keyword = '';
  loadList();
}

onMounted(async () => {
  await loadOptions();
  await loadList();
});
</script>
