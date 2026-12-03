<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>波次拣货</h1>
        <p>将同仓库已分配出库单合并组波，按库位与批次汇总 SKU 拣货并处理短拣差异</p>
      </div>
      <el-button type="primary" @click="openCreateDialog">＋ 新建波次</el-button>
    </div>

    <div class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model="query.keyword"
            clearable
            placeholder="波次号 / 备注"
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.warehouseId" clearable placeholder="全部仓库" style="width: 150px">
            <el-option
              v-for="w in warehouseOptions"
              :key="w.id"
              :label="w.warehouseName"
              :value="w.id"
            />
          </el-select>
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 140px">
            <el-option
              v-for="s in statusOptions"
              :key="s.value"
              :label="s.label"
              :value="s.value"
            />
          </el-select>
          <el-button type="primary" native-type="submit">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="waves" row-key="id" stripe>
        <el-table-column prop="waveNo" label="波次号" min-width="180" fixed="left">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.id)">{{ row.waveNo }}</el-button>
          </template>
        </el-table-column>
        <el-table-column prop="warehouseName" label="仓库" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ row.warehouseName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="totalOrders" label="订单数" width="84" align="right">
          <template #default="{ row }">{{ row.totalOrders ?? 0 }}</template>
        </el-table-column>
        <el-table-column prop="totalSkus" label="SKU数" width="84" align="right">
          <template #default="{ row }">{{ row.totalSkus ?? 0 }}</template>
        </el-table-column>
        <el-table-column prop="totalItems" label="应拣件数" width="96" align="right">
          <template #default="{ row }">{{ row.totalItems ?? 0 }}</template>
        </el-table-column>
        <el-table-column prop="pickedQuantity" label="实拣件数" width="96" align="right">
          <template #default="{ row }">{{ row.pickedQuantity ?? 0 }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="104" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusMeta(row.status).tagType" effect="light">
              {{ getStatusMeta(row.status).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注 / 短拣说明" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.remark || '-' }}</template>
        </el-table-column>
        <el-table-column prop="createBy" label="创建人" width="100">
          <template #default="{ row }">{{ row.createBy || '-' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="168">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.id)">
              {{ canPickStatus(row.status) ? '详情与拣货' : '查看详情' }}
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无波次记录" :image-size="72" />
        </template>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pageNo"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadWaves"
        />
      </div>
    </div>

    <!-- 新建波次弹窗 -->
    <el-dialog
      v-model="createVisible"
      title="新建波次（合并已分配出库单）"
      width="860px"
      top="5vh"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form :model="createForm" label-width="90px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="选择仓库" required>
              <el-select
                v-model="createForm.warehouseId"
                placeholder="请选择仓库"
                style="width: 100%"
                @change="loadCandidateOrders"
              >
                <el-option
                  v-for="w in warehouseOptions"
                  :key="w.id"
                  :label="w.warehouseName"
                  :value="w.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="波次规则">
              <el-select
                v-model="createForm.waveRuleId"
                clearable
                allow-create
                filterable
                placeholder="选填，如按库区聚合"
                style="width: 100%"
              >
                <el-option label="按库位聚合拣货 (BY_LOCATION)" value="BY_LOCATION" />
                <el-option label="按货主聚合拣货 (BY_OWNER)" value="BY_OWNER" />
                <el-option label="加急单优先波次 (URGENT)" value="URGENT" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="波次备注">
              <el-input v-model="createForm.remark" placeholder="选填，例如上午第一批拣货波次" />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="candidate-header">
          <div>
            <strong>可选出库单</strong>
            <span class="candidate-tip">仅展示当前仓库“已分配 (ALLOCATED)”且尚未组波的出库单</span>
          </div>
          <span class="candidate-summary">
            已选 <b>{{ selectedOrders.length }}</b> 单，共 <b>{{ selectedTotalQty }}</b> 件
          </span>
        </div>

        <el-table
          v-loading="candidateLoading"
          :data="candidateOrders"
          border
          size="small"
          max-height="320"
          row-key="id"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="46" align="center" />
          <el-table-column prop="orderNo" label="出库单号" min-width="175" />
          <el-table-column prop="ownerName" label="货主" min-width="120" show-overflow-tooltip>
            <template #default="{ row }">{{ row.ownerName || '-' }}</template>
          </el-table-column>
          <el-table-column prop="consignee" label="收货人" width="100" show-overflow-tooltip>
            <template #default="{ row }">{{ row.consignee || '-' }}</template>
          </el-table-column>
          <el-table-column prop="totalQuantity" label="总数量" width="84" align="right">
            <template #default="{ row }">{{ row.totalQuantity ?? 0 }}</template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" width="160">
            <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
          </el-table-column>
          <template #empty>
            <el-empty
              :description="
                createForm.warehouseId
                  ? '该仓库暂无已分配且未组波的出库单'
                  : '请先选择仓库'
              "
              :image-size="60"
            />
          </template>
        </el-table>
      </el-form>

      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="createSaving"
          :disabled="!selectedOrders.length"
          @click="submitCreateWave"
        >
          确认组波 ({{ selectedOrders.length }} 单)
        </el-button>
      </template>
    </el-dialog>

    <!-- 波次详情与拣货抽屉 -->
    <el-drawer
      v-model="detailVisible"
      title="波次详情与 SKU 拣货"
      size="min(980px, 95vw)"
      destroy-on-close
    >
      <div v-loading="detailLoading" class="drawer-body">
        <template v-if="waveDetail">
          <div class="detail-top-bar">
            <div class="detail-wave-title">
              <span class="detail-wave-no">{{ waveDetail.waveNo }}</span>
              <el-tag :type="getStatusMeta(waveDetail.status).tagType" effect="light">
                {{ getStatusMeta(waveDetail.status).label }}
              </el-tag>
            </div>
            <div v-if="canPickStatus(waveDetail.status)" class="detail-top-actions">
              <el-button size="small" @click="fillAllPicked">一键全量实拣</el-button>
              <el-button type="primary" size="small" :loading="pickSubmitting" @click="submitPick">
                提交拣货结果
              </el-button>
            </div>
          </div>

          <el-descriptions :column="3" border size="small" class="detail-descriptions">
            <el-descriptions-item label="所属仓库">{{ waveDetail.warehouseName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="波次规则">{{ waveDetail.waveRuleId || '-' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatTime(waveDetail.createTime) }}</el-descriptions-item>
            <el-descriptions-item label="订单数 / SKU数">
              {{ waveDetail.totalOrders ?? 0 }} 单 / {{ waveDetail.totalSkus ?? 0 }} SKU
            </el-descriptions-item>
            <el-descriptions-item label="应拣 / 实拣">
              {{ waveDetail.totalItems ?? 0 }} / {{ waveDetail.pickedQuantity ?? 0 }}
            </el-descriptions-item>
            <el-descriptions-item label="创建人">{{ waveDetail.createBy || '-' }}</el-descriptions-item>
            <el-descriptions-item label="备注 / 短拣记录" :span="3">
              {{ waveDetail.remark || '无' }}
            </el-descriptions-item>
          </el-descriptions>

          <h3 class="detail-section-title">包含出库单 ({{ waveDetail.orders?.length || 0 }})</h3>
          <el-table :data="waveDetail.orders || []" border size="small" class="detail-table">
            <el-table-column prop="orderNo" label="出库单号" min-width="180" />
            <el-table-column prop="ownerName" label="货主" min-width="130">
              <template #default="{ row }">{{ row.ownerName || '-' }}</template>
            </el-table-column>
            <el-table-column prop="totalQuantity" label="单据总数量" width="110" align="right">
              <template #default="{ row }">{{ row.totalQuantity ?? 0 }}</template>
            </el-table-column>
            <el-table-column prop="status" label="订单状态" width="110" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="getOrderStatusType(row.status)">
                  {{ getOrderStatusLabel(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>

          <div class="pick-section-head">
            <h3 class="detail-section-title" style="margin: 0">
              SKU 拣货汇总表 ({{ pickRows.length }})
            </h3>
            <span v-if="canPickStatus(waveDetail.status)" class="pick-hint">
              实拣小于应拣时将自动标记为“短拣 (SHORT_PICKED)”，并允许按实拣数量继续打包发货
            </span>
          </div>

          <el-table :data="pickRows" border size="small" class="detail-table">
            <el-table-column prop="locationCode" label="库位" width="100">
              <template #default="{ row }">{{ row.locationCode || '-' }}</template>
            </el-table-column>
            <el-table-column prop="productCode" label="物资编码" width="115" show-overflow-tooltip>
              <template #default="{ row }">{{ row.productCode || '-' }}</template>
            </el-table-column>
            <el-table-column prop="productName" label="物资名称" min-width="140" show-overflow-tooltip />
            <el-table-column prop="batchNumber" label="批次号" min-width="115" show-overflow-tooltip>
              <template #default="{ row }">{{ row.batchNumber || '-' }}</template>
            </el-table-column>
            <el-table-column prop="allocatedQuantity" label="应拣" width="70" align="right" />
            <el-table-column label="实拣数量" width="132" align="center">
              <template #default="{ row }">
                <el-input-number
                  v-if="canPickStatus(waveDetail.status)"
                  v-model="row.pickedQuantity"
                  :min="0"
                  :max="row.allocatedQuantity"
                  :step="1"
                  :precision="0"
                  size="small"
                  controls-position="right"
                  style="width: 106px"
                />
                <span v-else>{{ row.pickedQuantity }}</span>
              </template>
            </el-table-column>
            <el-table-column label="短拣差异" width="84" align="right">
              <template #default="{ row }">
                <span
                  :class="{
                    'short-diff-warn': row.allocatedQuantity - row.pickedQuantity > 0,
                  }"
                >
                  {{ Math.max(0, row.allocatedQuantity - row.pickedQuantity) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="短拣原因" min-width="155">
              <template #default="{ row }">
                <el-input
                  v-if="canPickStatus(waveDetail.status)"
                  v-model="row.shortReason"
                  size="small"
                  :disabled="row.pickedQuantity >= row.allocatedQuantity"
                  :placeholder="
                    row.pickedQuantity < row.allocatedQuantity ? '请输入短拣原因' : '无差异'
                  "
                />
                <span v-else>{{ row.shortReason || '-' }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="getStatusMeta(row.status || '').tagType">
                  {{ getStatusMeta(row.status || '').label }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </template>
      </div>
    </el-drawer>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  listOutboundOrders,
  listWarehouseOptions,
  type OutboundOrderVo,
  type WarehouseOption,
} from '../../api/outbound';
import {
  createWave,
  getWaveDetail,
  listWaves,
  pickWave,
  type WaveDetailVo,
  type WaveVo,
} from '../../api/waves';

interface EditablePickRow {
  summaryId: string;
  skuId: string;
  productCode?: string;
  productName?: string;
  locationCode?: string;
  batchNumber?: string;
  allocatedQuantity: number;
  pickedQuantity: number;
  shortReason: string;
  status?: string;
}

const statusOptions = [
  { value: 'PENDING', label: '待拣货', tagType: 'info' as const },
  { value: 'PICKING', label: '拣货中', tagType: 'warning' as const },
  { value: 'PICKED', label: '已拣货', tagType: 'success' as const },
  { value: 'SHORT_PICKED', label: '短拣', tagType: 'danger' as const },
  { value: 'COMPLETED', label: '已完成', tagType: 'success' as const },
  { value: 'CANCELLED', label: '已取消', tagType: 'info' as const },
];

const orderStatusMap: Record<
  string,
  { label: string; type: 'info' | 'warning' | 'primary' | 'danger' | 'success' }
> = {
  PENDING: { label: '待分配', type: 'info' },
  ALLOCATED: { label: '已分配', type: 'warning' },
  PICKED: { label: '已拣货', type: 'primary' },
  SHORT_PICKED: { label: '短拣', type: 'danger' },
  PARTIAL_SHIPPED: { label: '部分发货', type: 'warning' },
  SHIPPED: { label: '已发货', type: 'success' },
  CANCELLED: { label: '已取消', type: 'info' },
};

function getStatusMeta(status: string) {
  return (
    statusOptions.find((item) => item.value === status) || {
      value: status,
      label: status || '-',
      tagType: 'info' as const,
    }
  );
}

function getOrderStatusLabel(status: string): string {
  return orderStatusMap[status]?.label || status || '-';
}

function getOrderStatusType(status: string) {
  return orderStatusMap[status]?.type || 'info';
}

function canPickStatus(status?: string): boolean {
  return status === 'PENDING' || status === 'PICKING';
}

function formatTime(val?: string | null): string {
  if (!val) return '-';
  return String(val).replace('T', ' ').slice(0, 19);
}

const warehouseOptions = ref<WarehouseOption[]>([]);
const loading = ref(false);
const waves = ref<WaveVo[]>([]);
const pageNo = ref(1);
const pageSize = ref(10);
const total = ref(0);

const query = reactive({
  keyword: '',
  warehouseId: '',
  status: '',
});

// 新建波次弹窗
const createVisible = ref(false);
const createSaving = ref(false);
const candidateLoading = ref(false);
const candidateOrders = ref<OutboundOrderVo[]>([]);
const selectedOrders = ref<OutboundOrderVo[]>([]);

const createForm = reactive({
  warehouseId: '',
  waveRuleId: 'BY_LOCATION',
  remark: '',
});

const selectedTotalQty = computed(() =>
  selectedOrders.value.reduce((sum, order) => sum + (Number(order.totalQuantity) || 0), 0),
);

// 波次详情与拣货抽屉
const detailVisible = ref(false);
const detailLoading = ref(false);
const pickSubmitting = ref(false);
const waveDetail = ref<WaveDetailVo | null>(null);
const pickRows = ref<EditablePickRow[]>([]);

async function loadWarehouses() {
  warehouseOptions.value = (await listWarehouseOptions().catch(() => [])) || [];
}

async function loadWaves() {
  loading.value = true;
  try {
    const res = await listWaves({
      pageNo: pageNo.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      warehouseId: query.warehouseId || undefined,
      status: query.status || undefined,
    });
    waves.value = res?.records || [];
    total.value = res?.total || 0;
  } catch {
    // request.ts 已提示
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  pageNo.value = 1;
  void loadWaves();
}

function handleReset() {
  query.keyword = '';
  query.warehouseId = '';
  query.status = '';
  pageNo.value = 1;
  void loadWaves();
}

async function openCreateDialog() {
  createForm.warehouseId = warehouseOptions.value[0]?.id || '';
  createForm.waveRuleId = 'BY_LOCATION';
  createForm.remark = '';
  selectedOrders.value = [];
  candidateOrders.value = [];
  createVisible.value = true;
  if (createForm.warehouseId) {
    await loadCandidateOrders();
  }
}

async function loadCandidateOrders() {
  selectedOrders.value = [];
  if (!createForm.warehouseId) {
    candidateOrders.value = [];
    return;
  }
  candidateLoading.value = true;
  try {
    const res = await listOutboundOrders({
      warehouseId: createForm.warehouseId,
      status: 'ALLOCATED',
      pageNo: 1,
      pageSize: 200,
    });
    candidateOrders.value = (res?.records || []).filter((o) => !o.waveId && !o.waveNo);
  } catch {
    candidateOrders.value = [];
  } finally {
    candidateLoading.value = false;
  }
}

function handleSelectionChange(rows: OutboundOrderVo[]) {
  selectedOrders.value = rows;
}

async function submitCreateWave() {
  if (!createForm.warehouseId) {
    ElMessage.warning('请选择仓库');
    return;
  }
  if (!selectedOrders.value.length) {
    ElMessage.warning('请至少选择一张已分配出库单');
    return;
  }
  createSaving.value = true;
  try {
    const created = await createWave({
      warehouseId: createForm.warehouseId,
      orderIds: selectedOrders.value.map((o) => o.id),
      waveRuleId: createForm.waveRuleId || undefined,
      remark: createForm.remark.trim() || undefined,
    });
    ElMessage.success(`波次 ${created.waveNo || ''} 创建成功`);
    createVisible.value = false;
    pageNo.value = 1;
    await loadWaves();
  } catch {
    // request.ts 已提示
  } finally {
    createSaving.value = false;
  }
}

function syncPickRows(detail: WaveDetailVo) {
  pickRows.value = (detail.summaries || []).map((s) => ({
    summaryId: s.id,
    skuId: s.skuId,
    productCode: s.productCode,
    productName: s.productName,
    locationCode: s.locationCode,
    batchNumber: s.batchNumber,
    allocatedQuantity: Number(s.allocatedQuantity) || 0,
    pickedQuantity: canPickStatus(detail.status)
      ? Number(s.pickedQuantity || s.allocatedQuantity) || 0
      : Number(s.pickedQuantity) || 0,
    shortReason: '',
    status: s.status,
  }));
}

async function openDetail(id: string) {
  detailVisible.value = true;
  detailLoading.value = true;
  waveDetail.value = null;
  pickRows.value = [];
  try {
    const detail = await getWaveDetail(id);
    waveDetail.value = detail;
    syncPickRows(detail);
  } catch {
    detailVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
}

function fillAllPicked() {
  for (const row of pickRows.value) {
    row.pickedQuantity = row.allocatedQuantity;
    row.shortReason = '';
  }
}

async function submitPick() {
  if (!waveDetail.value) return;
  if (!pickRows.value.length) {
    ElMessage.warning('当前波次没有待拣货的 SKU 明细');
    return;
  }

  const shortRows = pickRows.value.filter((row) => row.pickedQuantity < row.allocatedQuantity);
  if (shortRows.length > 0) {
    const missingReason = shortRows.find((r) => !r.shortReason.trim());
    if (missingReason) {
      ElMessage.warning(
        `商品 ${missingReason.productName || missingReason.productCode} 存在短拣，请填写短拣原因`,
      );
      return;
    }
    const confirmed = await ElMessageBox.confirm(
      `当前有 ${shortRows.length} 条明细实拣小于应拣，提交后波次与订单将标记为“短拣 (SHORT_PICKED)”，后续仍可按实拣数量打包发货。确认提交？`,
      '短拣确认',
      { type: 'warning', confirmButtonText: '确认提交短拣', cancelButtonText: '返回检查' },
    ).then(
      () => true,
      () => false,
    );
    if (!confirmed) return;
  }

  pickSubmitting.value = true;
  try {
    const updated = await pickWave(waveDetail.value.id, {
      items: pickRows.value.map((row) => ({
        summaryId: row.summaryId,
        pickedQuantity: Number(row.pickedQuantity) || 0,
        shortReason:
          row.pickedQuantity < row.allocatedQuantity ? row.shortReason.trim() : undefined,
      })),
    });
    waveDetail.value = updated;
    syncPickRows(updated);
    ElMessage.success(shortRows.length > 0 ? '短拣结果已提交并记录差异' : '波次拣货已全部完成');
    await loadWaves();
  } catch {
    // request.ts 已提示
  } finally {
    pickSubmitting.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadWarehouses(), loadWaves()]);
});
</script>

<style scoped>
.candidate-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin: 6px 0 10px;
  gap: 12px;
  flex-wrap: wrap;
}

.candidate-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #8490a0;
}

.candidate-summary {
  font-size: 13px;
  color: #4b5563;
}

.candidate-summary b {
  color: #2864ff;
}

.detail-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.detail-wave-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-wave-no {
  font-size: 18px;
  font-weight: 700;
  color: #182334;
}

.detail-top-actions {
  display: flex;
  gap: 8px;
}

.detail-descriptions {
  margin-bottom: 18px;
}

.detail-section-title {
  margin: 18px 0 10px;
  font-size: 14px;
  font-weight: 600;
  color: #182334;
}

.pick-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin: 18px 0 10px;
}

.pick-hint {
  font-size: 12px;
  color: #d97706;
}

.detail-table {
  margin-bottom: 8px;
}

.short-diff-warn {
  color: #dc2626;
  font-weight: 700;
}
</style>
