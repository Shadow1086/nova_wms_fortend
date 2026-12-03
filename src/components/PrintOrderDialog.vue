<template>
  <el-dialog
    :model-value="modelValue"
    :title="dialogTitle"
    width="860px"
    top="4vh"
    destroy-on-close
    class="print-order-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="print-preview-wrap">
      <div class="print-sheet">
        <div class="sheet-header">
          <div class="sheet-org">星辰 WMS 仓储管理系统</div>
          <h2>{{ resolvedTitle }}</h2>
          <div class="sheet-meta-bar">
            <span>单据编号：<strong>{{ orderNo || '-' }}</strong></span>
            <span>打印时间：{{ printTime }}</span>
          </div>
        </div>

        <div class="sheet-info-grid">
          <div class="info-cell">
            <span class="info-label">单据类型</span>
            <span class="info-value">{{ orderTypeLabel }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">所属仓库</span>
            <span class="info-value">{{ warehouseName || '-' }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">货主</span>
            <span class="info-value">{{ ownerName || '-' }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">单据时间</span>
            <span class="info-value">{{ orderTime || '-' }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">单据状态</span>
            <span class="info-value">{{ status || '-' }}</span>
          </div>
          <div v-for="field in normalizedExtraFields" :key="field.label" class="info-cell">
            <span class="info-label">{{ field.label }}</span>
            <span class="info-value">{{ field.value }}</span>
          </div>
          <div class="info-cell info-cell-full">
            <span class="info-label">备注</span>
            <span class="info-value">{{ remark || '无' }}</span>
          </div>
        </div>

        <table class="sheet-table">
          <thead>
            <tr>
              <th style="width: 48px">序号</th>
              <th>物资编码</th>
              <th>物资名称</th>
              <th>规格</th>
              <th style="width: 60px">单位</th>
              <th>批次号</th>
              <th class="num-col" style="width: 78px">数量</th>
              <th class="num-col" style="width: 92px">单价 (元)</th>
              <th class="num-col" style="width: 102px">金额 (元)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!items.length">
              <td colspan="9" class="empty-cell">暂无商品明细</td>
            </tr>
            <tr v-for="(item, index) in items" :key="`${item.productCode || item.productName}-${index}`">
              <td class="center-col">{{ index + 1 }}</td>
              <td>{{ item.productCode || '-' }}</td>
              <td>{{ item.productName || '-' }}</td>
              <td>{{ item.productSpec || '-' }}</td>
              <td class="center-col">{{ item.unit || '-' }}</td>
              <td>{{ item.batchNumber || '-' }}</td>
              <td class="num-col">{{ formatQty(item.quantity) }}</td>
              <td class="num-col">{{ formatMoney(item.unitPrice) }}</td>
              <td class="num-col">{{ formatMoney(calcItemAmount(item)) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="6" class="total-label">合计</td>
              <td class="num-col"><strong>{{ formatQty(totalQuantity) }}</strong></td>
              <td class="num-col">-</td>
              <td class="num-col"><strong>{{ formatMoney(totalAmount) }}</strong></td>
            </tr>
          </tfoot>
        </table>

        <div class="sheet-signatures">
          <div class="sig-item">制单人：________________</div>
          <div class="sig-item">审核人：________________</div>
          <div class="sig-item">仓管员：________________</div>
          <div class="sig-item">{{ signOffLabel }}：________________</div>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <el-button type="primary" @click="handlePrint">打印单据</el-button>
    </template>
  </el-dialog>

  <Teleport to="body">
    <div v-if="modelValue" class="wms-print-portal" aria-hidden="true">
      <div class="print-sheet">
        <div class="sheet-header">
          <div class="sheet-org">星辰 WMS 仓储管理系统</div>
          <h2>{{ resolvedTitle }}</h2>
          <div class="sheet-meta-bar">
            <span>单据编号：<strong>{{ orderNo || '-' }}</strong></span>
            <span>打印时间：{{ printTime }}</span>
          </div>
        </div>

        <div class="sheet-info-grid">
          <div class="info-cell">
            <span class="info-label">单据类型</span>
            <span class="info-value">{{ orderTypeLabel }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">所属仓库</span>
            <span class="info-value">{{ warehouseName || '-' }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">货主</span>
            <span class="info-value">{{ ownerName || '-' }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">单据时间</span>
            <span class="info-value">{{ orderTime || '-' }}</span>
          </div>
          <div class="info-cell">
            <span class="info-label">单据状态</span>
            <span class="info-value">{{ status || '-' }}</span>
          </div>
          <div v-for="field in normalizedExtraFields" :key="`p-${field.label}`" class="info-cell">
            <span class="info-label">{{ field.label }}</span>
            <span class="info-value">{{ field.value }}</span>
          </div>
          <div class="info-cell info-cell-full">
            <span class="info-label">备注</span>
            <span class="info-value">{{ remark || '无' }}</span>
          </div>
        </div>

        <table class="sheet-table">
          <thead>
            <tr>
              <th style="width: 48px">序号</th>
              <th>物资编码</th>
              <th>物资名称</th>
              <th>规格</th>
              <th style="width: 60px">单位</th>
              <th>批次号</th>
              <th class="num-col" style="width: 78px">数量</th>
              <th class="num-col" style="width: 92px">单价 (元)</th>
              <th class="num-col" style="width: 102px">金额 (元)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!items.length">
              <td colspan="9" class="empty-cell">暂无商品明细</td>
            </tr>
            <tr v-for="(item, index) in items" :key="`p-${item.productCode || item.productName}-${index}`">
              <td class="center-col">{{ index + 1 }}</td>
              <td>{{ item.productCode || '-' }}</td>
              <td>{{ item.productName || '-' }}</td>
              <td>{{ item.productSpec || '-' }}</td>
              <td class="center-col">{{ item.unit || '-' }}</td>
              <td>{{ item.batchNumber || '-' }}</td>
              <td class="num-col">{{ formatQty(item.quantity) }}</td>
              <td class="num-col">{{ formatMoney(item.unitPrice) }}</td>
              <td class="num-col">{{ formatMoney(calcItemAmount(item)) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="6" class="total-label">合计</td>
              <td class="num-col"><strong>{{ formatQty(totalQuantity) }}</strong></td>
              <td class="num-col">-</td>
              <td class="num-col"><strong>{{ formatMoney(totalAmount) }}</strong></td>
            </tr>
          </tfoot>
        </table>

        <div class="sheet-signatures">
          <div class="sig-item">制单人：________________</div>
          <div class="sig-item">审核人：________________</div>
          <div class="sig-item">仓管员：________________</div>
          <div class="sig-item">{{ signOffLabel }}：________________</div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

export interface PrintOrderItem {
  productCode?: string;
  productName: string;
  productSpec?: string;
  unit?: string;
  quantity: number;
  unitPrice?: number;
  amount?: number;
  batchNumber?: string;
}

export interface PrintExtraField {
  label: string;
  value?: string | number | null;
}

export interface PrintOrderDialogProps {
  modelValue: boolean;
  title?: string;
  orderNo?: string;
  orderType?: string;
  warehouseName?: string;
  ownerName?: string;
  orderTime?: string;
  status?: string;
  remark?: string;
  extraFields?: PrintExtraField[];
  items?: PrintOrderItem[];
}

const props = withDefaults(defineProps<PrintOrderDialogProps>(), {
  title: '',
  orderNo: '',
  orderType: 'OUTBOUND',
  warehouseName: '',
  ownerName: '',
  orderTime: '',
  status: '',
  remark: '',
  extraFields: () => [],
  items: () => [],
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const printTime = ref(formatNow());

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      printTime.value = formatNow();
    }
  },
);

const isInbound = computed(() => {
  const t = (props.orderType || '').toUpperCase();
  return t === 'INBOUND' || t.includes('入库');
});

const resolvedTitle = computed(() => {
  if (props.title) {
    return props.title;
  }
  return isInbound.value ? '物资入库单' : '物资出库单';
});

const dialogTitle = computed(() => `${resolvedTitle.value}打印预览`);

const orderTypeLabel = computed(() => {
  if (!props.orderType) {
    return isInbound.value ? '入库单' : '出库单';
  }
  const upper = props.orderType.toUpperCase();
  if (upper === 'INBOUND') {
    return '入库单';
  }
  if (upper === 'OUTBOUND') {
    return '出库单';
  }
  return props.orderType;
});

const signOffLabel = computed(() => (isInbound.value ? '送货/经办人' : '领料/签收人'));

const normalizedExtraFields = computed(() =>
  (props.extraFields || []).map((f) => ({
    label: f.label,
    value: f.value === null || f.value === undefined || f.value === '' ? '-' : String(f.value),
  })),
);

function calcItemAmount(item: PrintOrderItem): number {
  if (typeof item.amount === 'number' && !Number.isNaN(item.amount)) {
    return item.amount;
  }
  const qty = Number(item.quantity) || 0;
  const price = Number(item.unitPrice) || 0;
  return qty * price;
}

const totalQuantity = computed(() =>
  props.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
);

const totalAmount = computed(() =>
  props.items.reduce((sum, item) => sum + calcItemAmount(item), 0),
);

function formatQty(val?: number): string {
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? String(num) : '0';
}

function formatMoney(val?: number): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) {
    return '0.00';
  }
  return num.toFixed(2);
}

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function handlePrint(): void {
  printTime.value = formatNow();
  window.print();
}
</script>

<style scoped>
.print-preview-wrap {
  max-height: 70vh;
  overflow-y: auto;
  padding: 4px;
  background: #f4f7fb;
  border-radius: 6px;
}

.print-sheet {
  background: #ffffff;
  color: #111827;
  padding: 28px 30px;
  border: 1px solid #e5e7eb;
  font-size: 13px;
  line-height: 1.5;
}

.sheet-header {
  text-align: center;
  border-bottom: 2px solid #182334;
  padding-bottom: 12px;
  margin-bottom: 16px;
}

.sheet-org {
  font-size: 12px;
  color: #6b7280;
  letter-spacing: 1px;
}

.sheet-header h2 {
  margin: 4px 0 8px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 2px;
}

.sheet-meta-bar {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #374151;
}

.sheet-info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid #d1d5db;
  margin-bottom: 16px;
}

.info-cell {
  display: flex;
  border-right: 1px solid #d1d5db;
  border-bottom: 1px solid #d1d5db;
  min-height: 32px;
}

.info-cell:nth-child(3n) {
  border-right: 0;
}

.info-cell-full {
  grid-column: 1 / -1;
  border-right: 0;
  border-bottom: 0;
}

.info-label {
  width: 82px;
  flex: none;
  padding: 6px 8px;
  background: #f9fafb;
  color: #4b5563;
  border-right: 1px solid #e5e7eb;
  font-weight: 600;
}

.info-value {
  padding: 6px 10px;
  flex: 1;
  word-break: break-all;
}

.sheet-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 24px;
  font-size: 12px;
}

.sheet-table th,
.sheet-table td {
  border: 1px solid #9ca3af;
  padding: 7px 8px;
  text-align: left;
}

.sheet-table th {
  background: #f3f4f6;
  font-weight: 600;
  text-align: center;
}

.sheet-table .center-col {
  text-align: center;
}

.sheet-table .num-col {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.sheet-table .total-label {
  text-align: right;
  font-weight: 700;
  background: #f9fafb;
}

.sheet-table tfoot td {
  background: #f9fafb;
}

.empty-cell {
  text-align: center !important;
  color: #9ca3af;
  padding: 18px !important;
}

.sheet-signatures {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  padding-top: 10px;
  font-size: 12px;
  color: #374151;
}
</style>
