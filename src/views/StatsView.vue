<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>出入库统计</h1>
        <p>支持按月、季度、年、物资种类与物资名称多维度统计数量与金额</p>
      </div>
    </div>

    <section class="table-panel module-panel">
      <div class="stats-tabs">
        <el-tabs v-model="activeTab" @tab-change="loadStats">
          <el-tab-pane label="出库统计" name="OUTBOUND" />
          <el-tab-pane label="入库统计" name="INBOUND" />
        </el-tabs>

        <el-radio-group v-model="dimension" @change="loadStats">
          <el-radio-button value="MONTH">按月</el-radio-button>
          <el-radio-button value="QUARTER">按季度</el-radio-button>
          <el-radio-button value="YEAR">按年</el-radio-button>
          <el-radio-button value="CATEGORY">按物资种类</el-radio-button>
          <el-radio-button value="PRODUCT">按物资名称</el-radio-button>
        </el-radio-group>
      </div>

      <div class="toolbar">
        <el-form inline @submit.prevent="loadStats">
          <el-select v-model="filters.warehouseId" clearable placeholder="全部仓库" style="width: 150px">
            <el-option
              v-for="w in warehouseOptions"
              :key="w.id"
              :label="w.warehouseName"
              :value="w.id"
            />
          </el-select>
          <el-select v-model="filters.ownerId" clearable placeholder="全部货主" style="width: 150px">
            <el-option
              v-for="o in ownerOptions"
              :key="o.id"
              :label="o.ownerName"
              :value="o.id"
            />
          </el-select>
          <el-select v-model="filters.categoryId" clearable placeholder="全部类别" style="width: 150px">
            <el-option
              v-for="c in categoryOptions"
              :key="c.id"
              :label="c.categoryName"
              :value="c.id"
            />
          </el-select>
          <el-input
            v-model.trim="filters.productName"
            clearable
            placeholder="物资名称"
            style="width: 160px"
          />
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 240px"
          />
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form>
      </div>

      <div class="summary-row">
        <div>
          <span>{{ activeTab === 'OUTBOUND' ? '出库总数量' : '入库总数量' }}</span>
          <b>{{ formatNum(stats.totalQuantity) }}</b>
        </div>
        <div>
          <span>{{ activeTab === 'OUTBOUND' ? '出库总金额' : '入库总金额' }}</span>
          <b>{{ formatMoney(stats.totalAmount) }}</b>
        </div>
        <div>
          <span>统计单据数</span>
          <b>{{ formatNum(stats.orderCount) }}</b>
        </div>
      </div>

      <div v-loading="loading" class="stats-body">
        <div v-if="stats.rows.length" class="bar-chart">
          <div class="chart-title">金额分布对比（按{{ dimensionLabel }}）</div>
          <div v-for="row in stats.rows" :key="`${row.code || ''}-${row.label}`" class="bar-item">
            <div class="bar-label" :title="row.label">{{ row.label }}</div>
            <div class="bar-track">
              <div
                class="bar-fill"
                :class="activeTab === 'OUTBOUND' ? 'fill-out' : 'fill-in'"
                :style="{ width: calcBarWidth(row.amount) }"
              />
            </div>
            <div class="bar-meta">
              <strong>{{ formatMoney(row.amount) }}</strong>
              <span>{{ formatNum(row.quantity) }} 件 / {{ formatNum(row.orderCount) }} 单</span>
            </div>
          </div>
        </div>

        <el-table :data="stats.rows" stripe>
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="label" :label="dimensionLabel" min-width="180" />
          <el-table-column prop="code" label="编码" min-width="130">
            <template #default="{ row }">{{ row.code || '-' }}</template>
          </el-table-column>
          <el-table-column prop="orderCount" label="单据数" width="110" align="right" />
          <el-table-column prop="quantity" label="数量" width="120" align="right">
            <template #default="{ row }">{{ formatNum(row.quantity) }}</template>
          </el-table-column>
          <el-table-column prop="amount" label="金额 (元)" width="150" align="right">
            <template #default="{ row }">{{ formatMoney(row.amount) }}</template>
          </el-table-column>
          <el-table-column label="金额占比" width="110" align="right">
            <template #default="{ row }">{{ calcShare(row.amount) }}</template>
          </el-table-column>
          <template #empty>
            <el-empty description="当前筛选条件下暂无统计数据" :image-size="72" />
          </template>
        </el-table>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import {
  getCargoOwnerOptionsApi,
  getCategoryOptionsApi,
  getWarehouseOptionsApi,
  type CargoOwnerItem,
  type CategoryItem,
  type WarehouseItem,
} from '../api/basic';
import {
  getInboundStatsApi,
  getOutboundStatsApi,
  type StatsDimension,
  type StatsResponse,
} from '../api/stats';

const activeTab = ref<'OUTBOUND' | 'INBOUND'>('OUTBOUND');
const dimension = ref<StatsDimension>('MONTH');
const loading = ref(false);
const dateRange = ref<[string, string] | null>(null);

const filters = reactive({
  warehouseId: '',
  ownerId: '',
  categoryId: '',
  productName: '',
});

const warehouseOptions = ref<WarehouseItem[]>([]);
const ownerOptions = ref<CargoOwnerItem[]>([]);
const categoryOptions = ref<CategoryItem[]>([]);

const stats = ref<StatsResponse>({
  totalQuantity: 0,
  totalAmount: 0,
  orderCount: 0,
  rows: [],
});

const dimensionLabel = computed(() => {
  const map: Record<StatsDimension, string> = {
    MONTH: '月份',
    QUARTER: '季度',
    YEAR: '年份',
    CATEGORY: '物资种类',
    PRODUCT: '物资名称',
  };
  return map[dimension.value];
});

const maxAmount = computed(() => {
  const max = Math.max(...stats.value.rows.map((r) => Number(r.amount) || 0), 0);
  return max || 1;
});

function calcBarWidth(amount?: number): string {
  const val = Number(amount) || 0;
  if (val <= 0) return '0%';
  return `${Math.max(3, Math.round((val / maxAmount.value) * 100))}%`;
}

function calcShare(amount?: number): string {
  const total = Number(stats.value.totalAmount) || 0;
  if (total <= 0) return '0.0%';
  return `${(((Number(amount) || 0) / total) * 100).toFixed(1)}%`;
}

function formatNum(val?: number): string {
  return new Intl.NumberFormat('zh-CN').format(Number(val) || 0);
}

function formatMoney(val?: number): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
  }).format(Number(val) || 0);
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

async function loadStats(): Promise<void> {
  loading.value = true;
  try {
    const query = {
      dimension: dimension.value,
      warehouseId: filters.warehouseId || undefined,
      ownerId: filters.ownerId || undefined,
      categoryId: filters.categoryId || undefined,
      productName: filters.productName || undefined,
      startDate: dateRange.value?.[0] || undefined,
      endDate: dateRange.value?.[1] || undefined,
    };
    const data =
      activeTab.value === 'OUTBOUND'
        ? await getOutboundStatsApi(query)
        : await getInboundStatsApi(query);
    stats.value = {
      totalQuantity: Number(data?.totalQuantity) || 0,
      totalAmount: Number(data?.totalAmount) || 0,
      orderCount: Number(data?.orderCount) || 0,
      rows: data?.rows || [],
    };
  } catch {
    // 拦截器已提示
  } finally {
    loading.value = false;
  }
}

function resetFilters(): void {
  filters.warehouseId = '';
  filters.ownerId = '';
  filters.categoryId = '';
  filters.productName = '';
  dateRange.value = null;
  loadStats();
}

onMounted(async () => {
  await loadOptions();
  await loadStats();
});
</script>

<style scoped>
.stats-tabs {
  padding: 8px 18px 0;
  border-bottom: 1px solid #eef2f7;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.stats-tabs :deep(.el-tabs__header) {
  margin-bottom: 0;
}

.stats-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.bar-chart {
  background: #fbfcfe;
  border: 1px solid #eef2f7;
  border-radius: 6px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.chart-title {
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 4px;
}

.bar-item {
  display: grid;
  grid-template-columns: 150px 1fr 200px;
  gap: 12px;
  align-items: center;
}

.bar-label {
  font-size: 13px;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-track {
  height: 12px;
  background: #edf2f7;
  border-radius: 999px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.fill-out {
  background: linear-gradient(90deg, #2864ff, #5b8cff);
}

.fill-in {
  background: linear-gradient(90deg, #16a34a, #4ade80);
}

.bar-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
}

.bar-meta strong {
  color: #182334;
}
</style>
