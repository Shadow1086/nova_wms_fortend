<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>总览看板</h1>
        <p>实时掌握多仓库存规模、出入库金额趋势与效期/低库存预警</p>
      </div>
      <el-button type="primary" :loading="loading" @click="loadOverview">刷新数据</el-button>
    </div>

    <div v-loading="loading" class="kpi-grid">
      <div class="kpi-card">
        <span>总库存量 / 可用量</span>
        <strong>{{ formatNum(overview.totalStockQuantity) }}</strong>
        <small>可用 {{ formatNum(overview.totalAvailableQuantity) }} · SKU {{ formatNum(overview.totalSkuCount) }} 种</small>
      </div>
      <div class="kpi-card">
        <span>库存总金额</span>
        <strong>{{ formatMoney(overview.totalInventoryAmount) }}</strong>
        <small>按物资参考单价汇总估算</small>
      </div>
      <div class="kpi-card kpi-warn">
        <span>低库存预警</span>
        <strong>{{ formatNum(overview.lowStockCount) }}</strong>
        <small>可用库存 &le; 20 的批次记录</small>
      </div>
      <div class="kpi-card kpi-danger">
        <span>临期 / 过期预警</span>
        <strong>{{ formatNum(overview.expiringCount + overview.expiredCount) }}</strong>
        <small>临期 {{ formatNum(overview.expiringCount) }} · 已过期 {{ formatNum(overview.expiredCount) }}</small>
      </div>
      <div class="kpi-card">
        <span>待处理出库单</span>
        <strong>{{ formatNum(overview.pendingOutboundCount) }}</strong>
        <small>待分配或作业中的出库单</small>
      </div>
      <div class="kpi-card">
        <span>累计入 / 出库金额</span>
        <strong>{{ formatMoney(overview.totalOutboundAmount) }}</strong>
        <small>累计入库 {{ formatMoney(overview.totalInboundAmount) }}</small>
      </div>
    </div>

    <div class="dashboard-panels">
      <section class="table-panel module-panel">
        <div class="panel-header">
          <div>
            <b>月度出入库对比</b>
            <small>按月份展示入库与出库数量及金额</small>
          </div>
          <el-button link type="primary" @click="router.push('/stats')">查看多维统计 &rarr;</el-button>
        </div>

        <div v-if="overview.monthlyTrend.length" class="trend-bars">
          <div v-for="item in overview.monthlyTrend" :key="item.month" class="trend-row">
            <div class="trend-month">{{ item.month }}</div>
            <div class="trend-tracks">
              <div class="track-line">
                <span class="track-label">入库</span>
                <div class="track-bg">
                  <div class="track-fill track-in" :style="{ width: barWidth(item.inboundAmount) }" />
                </div>
                <span class="track-val">{{ formatMoney(item.inboundAmount) }} ({{ formatNum(item.inboundQty) }})</span>
              </div>
              <div class="track-line">
                <span class="track-label">出库</span>
                <div class="track-bg">
                  <div class="track-fill track-out" :style="{ width: barWidth(item.outboundAmount) }" />
                </div>
                <span class="track-val">{{ formatMoney(item.outboundAmount) }} ({{ formatNum(item.outboundQty) }})</span>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无月度趋势数据" :image-size="72" />
      </section>

      <section class="table-panel module-panel">
        <div class="panel-header">
          <div>
            <b>库存预警明细</b>
            <small>低库存、临期与过期批次优先提示</small>
          </div>
          <el-button link type="primary" @click="router.push('/inventory')">前往库存查询 &rarr;</el-button>
        </div>

        <el-table :data="overview.warningList" stripe size="small" max-height="420">
          <el-table-column prop="productCode" label="物资编码" min-width="110" />
          <el-table-column prop="productName" label="物资名称" min-width="140" show-overflow-tooltip />
          <el-table-column prop="warehouseName" label="仓库" min-width="100" />
          <el-table-column prop="locationCode" label="库位" min-width="95" />
          <el-table-column prop="batchNumber" label="批次" min-width="100" />
          <el-table-column prop="availableQuantity" label="可用量" width="80" align="right" />
          <el-table-column prop="expiryDate" label="效期" width="108">
            <template #default="{ row }">{{ row.expiryDate || '-' }}</template>
          </el-table-column>
          <el-table-column label="预警类型" width="96" fixed="right">
            <template #default="{ row }">
              <el-tag :type="warningTagType(row.warningTag)" size="small" effect="light">
                {{ warningTagLabel(row.warningTag) }}
              </el-tag>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="当前无库存预警，库存状态健康" :image-size="72" />
          </template>
        </el-table>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getOverviewStatsApi, type OverviewStats } from '../api/stats';

const router = useRouter();
const loading = ref(false);

const overview = ref<OverviewStats>({
  totalSkuCount: 0,
  totalStockQuantity: 0,
  totalAvailableQuantity: 0,
  totalInventoryAmount: 0,
  lowStockCount: 0,
  expiringCount: 0,
  expiredCount: 0,
  totalInboundAmount: 0,
  totalOutboundAmount: 0,
  pendingOutboundCount: 0,
  monthlyTrend: [],
  warningList: [],
});

const maxTrendAmount = computed(() => {
  let max = 0;
  for (const item of overview.value.monthlyTrend) {
    max = Math.max(max, Number(item.inboundAmount) || 0, Number(item.outboundAmount) || 0);
  }
  return max || 1;
});

function barWidth(amount?: number): string {
  const num = Number(amount) || 0;
  if (num <= 0) {
    return '0%';
  }
  return `${Math.max(4, Math.round((num / maxTrendAmount.value) * 100))}%`;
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

function warningTagType(tag?: string): 'danger' | 'warning' | 'info' | 'success' {
  if (tag === 'EXPIRED') return 'danger';
  if (tag === 'EXPIRING') return 'warning';
  if (tag === 'LOW_STOCK') return 'danger';
  return 'success';
}

function warningTagLabel(tag?: string): string {
  if (tag === 'EXPIRED') return '已过期';
  if (tag === 'EXPIRING') return '临期';
  if (tag === 'LOW_STOCK') return '低库存';
  return '正常';
}

async function loadOverview(): Promise<void> {
  loading.value = true;
  try {
    const data = await getOverviewStatsApi();
    overview.value = {
      ...overview.value,
      ...data,
      monthlyTrend: data?.monthlyTrend || [],
      warningList: data?.warningList || [],
    };
  } catch {
    // 拦截器已提示
  } finally {
    loading.value = false;
  }
}

onMounted(loadOverview);
</script>

<style scoped>
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.kpi-card {
  background: #ffffff;
  border: 1px solid #e7edf5;
  border-radius: 8px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.kpi-card span {
  font-size: 13px;
  color: #7b8798;
}

.kpi-card strong {
  font-size: 26px;
  font-weight: 700;
  color: #182334;
  line-height: 1.2;
}

.kpi-card small {
  font-size: 12px;
  color: #8c98a9;
}

.kpi-warn strong {
  color: #d97706;
}

.kpi-danger strong {
  color: #dc2626;
}

.dashboard-panels {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 18px;
}

.panel-header {
  padding: 16px 18px;
  border-bottom: 1px solid #eef2f7;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.panel-header b {
  display: block;
  font-size: 15px;
  color: #182334;
}

.panel-header small {
  color: #8490a0;
  font-size: 12px;
}

.trend-bars {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.trend-row {
  display: grid;
  grid-template-columns: 78px 1fr;
  gap: 12px;
  align-items: center;
}

.trend-month {
  font-weight: 600;
  color: #334155;
  font-size: 13px;
}

.trend-tracks {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.track-line {
  display: grid;
  grid-template-columns: 36px 1fr 150px;
  gap: 8px;
  align-items: center;
  font-size: 12px;
}

.track-label {
  color: #64748b;
}

.track-bg {
  height: 10px;
  background: #f1f5f9;
  border-radius: 999px;
  overflow: hidden;
}

.track-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.track-in {
  background: #22c55e;
}

.track-out {
  background: #2864ff;
}

.track-val {
  text-align: right;
  color: #334155;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1100px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dashboard-panels {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
