<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>入库单管理</h1>
        <p>录入物资入库单、确认入库同步增加库存与流水，并支持单据打印</p>
      </div>
      <el-button type="primary" @click="openCreate">＋ 新建入库单</el-button>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="入库单号 / 来源单号"
            style="width: 190px"
          />
          <el-select v-model="query.warehouseId" clearable placeholder="全部仓库" style="width: 140px">
            <el-option v-for="w in warehouseOptions" :key="w.id" :label="w.warehouseName" :value="w.id" />
          </el-select>
          <el-select v-model="query.ownerId" clearable placeholder="全部货主" style="width: 140px">
            <el-option v-for="o in ownerOptions" :key="o.id" :label="o.ownerName" :value="o.id" />
          </el-select>
          <el-input
            v-model.trim="query.productName"
            clearable
            placeholder="物资名称"
            style="width: 140px"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 120px">
            <el-option label="待入库" value="PENDING" />
            <el-option label="已入库" value="COMPLETED" />
          </el-select>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 230px"
          />
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="records" stripe>
        <el-table-column prop="orderNumber" label="入库单号" min-width="170">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">{{ row.orderNumber }}</el-button>
          </template>
        </el-table-column>
        <el-table-column prop="warehouseName" label="仓库" min-width="110" />
        <el-table-column prop="ownerName" label="货主" min-width="110" />
        <el-table-column prop="orderType" label="入库类型" width="100">
          <template #default="{ row }">{{ orderTypeLabel(row.orderType) }}</template>
        </el-table-column>
        <el-table-column prop="sourceNumber" label="来源单号" min-width="120">
          <template #default="{ row }">{{ row.sourceNumber || '-' }}</template>
        </el-table-column>
        <el-table-column prop="totalExpectedQuantity" label="应入数量" width="95" align="right" />
        <el-table-column prop="totalReceivedQuantity" label="实入数量" width="95" align="right" />
        <el-table-column label="单据金额" width="120" align="right">
          <template #default="{ row }">{{ formatMoney(row.totalAmount) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="92">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" effect="light">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="160" />
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.status === 'PENDING'" link type="primary" @click="openEdit(row)">
              编辑
            </el-button>
            <el-button v-if="row.status === 'PENDING'" link type="success" @click="openConfirm(row)">
              确认入库
            </el-button>
            <el-button link type="primary" @click="openPrint(row)">打印</el-button>
            <el-button v-if="row.status === 'PENDING'" link type="danger" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无入库单数据" :image-size="72" />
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

    <!-- 新建 / 编辑入库单弹窗 -->
    <el-dialog
      v-model="formVisible"
      :title="editingId ? '编辑入库单' : '新建入库单'"
      width="860px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="96px">
        <div class="form-grid">
          <el-form-item label="入库仓库" prop="warehouseId">
            <el-select v-model="form.warehouseId" placeholder="请选择仓库" style="width: 100%">
              <el-option v-for="w in warehouseOptions" :key="w.id" :label="w.warehouseName" :value="w.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="货主" prop="ownerId">
            <el-select v-model="form.ownerId" placeholder="请选择货主" style="width: 100%">
              <el-option v-for="o in ownerOptions" :key="o.id" :label="o.ownerName" :value="o.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="入库类型">
            <el-select v-model="form.orderType" style="width: 100%">
              <el-option label="采购入库" value="PURCHASE" />
              <el-option label="退货入库" value="RETURN" />
              <el-option label="调拨入库" value="TRANSFER" />
              <el-option label="其他入库" value="OTHER" />
            </el-select>
          </el-form-item>
          <el-form-item label="来源单号">
            <el-input v-model.trim="form.sourceNumber" placeholder="如采购单号 PO-2026001" />
          </el-form-item>
          <el-form-item label="预计到货">
            <el-date-picker
              v-model="form.expectedArrivalTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="选择预计到货时间"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model.trim="form.remarks" placeholder="选填备注信息" />
          </el-form-item>
        </div>

        <div class="items-header">
          <b>入库物资明细</b>
          <el-button type="primary" plain size="small" @click="addLine">＋ 添加明细行</el-button>
        </div>

        <el-table :data="form.items" border size="small">
          <el-table-column label="物资" min-width="230">
            <template #default="{ row }">
              <el-select
                v-model="row.productId"
                filterable
                placeholder="选择物资"
                style="width: 100%"
                @change="onProductChange(row)"
              >
                <el-option
                  v-for="p in productOptions"
                  :key="p.id"
                  :label="`${p.productCode} - ${p.productName}`"
                  :value="p.id"
                />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="数量" width="120">
            <template #default="{ row }">
              <el-input-number v-model="row.expectedQuantity" :min="1" :precision="0" size="small" style="width: 100%" />
            </template>
          </el-table-column>
          <el-table-column label="单价 (元)" width="130">
            <template #default="{ row }">
              <el-input-number v-model="row.unitPrice" :min="0" :precision="2" :step="1" size="small" style="width: 100%" />
            </template>
          </el-table-column>
          <el-table-column label="小计 (元)" width="110" align="right">
            <template #default="{ row }">
              {{ formatMoney((Number(row.expectedQuantity) || 0) * (Number(row.unitPrice) || 0)) }}
            </template>
          </el-table-column>
          <el-table-column label="备注" min-width="120">
            <template #default="{ row }">
              <el-input v-model="row.remarks" size="small" placeholder="选填" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="66" align="center">
            <template #default="{ $index }">
              <el-button link type="danger" :disabled="form.items.length <= 1" @click="removeLine($index)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="items-total">
          共 <b>{{ formTotalQty }}</b> 件，合计金额 <b>{{ formatMoney(formTotalAmount) }}</b>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">保存入库单</el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="入库单详情" width="840px" destroy-on-close>
      <div v-loading="detailLoading">
        <el-descriptions v-if="currentDetail" :column="3" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="入库单号">{{ currentDetail.orderNumber }}</el-descriptions-item>
          <el-descriptions-item label="入库类型">{{ orderTypeLabel(currentDetail.orderType) }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusType(currentDetail.status)" size="small">
              {{ statusLabel(currentDetail.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="所属仓库">{{ currentDetail.warehouseName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="货主">{{ currentDetail.ownerName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="来源单号">{{ currentDetail.sourceNumber || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ currentDetail.createTime || '-' }}</el-descriptions-item>
          <el-descriptions-item label="总金额">{{ formatMoney(currentDetail.totalAmount) }}</el-descriptions-item>
          <el-descriptions-item label="备注">{{ currentDetail.remarks || '无' }}</el-descriptions-item>
        </el-descriptions>

        <el-table v-if="currentDetail" :data="currentDetail.items || []" border size="small">
          <el-table-column type="index" label="序号" width="54" align="center" />
          <el-table-column prop="productCode" label="物资编码" min-width="110" />
          <el-table-column prop="productName" label="物资名称" min-width="140" />
          <el-table-column prop="categoryName" label="物资类别" min-width="100" />
          <el-table-column prop="unit" label="单位" width="66" align="center" />
          <el-table-column prop="expectedQuantity" label="应入数量" width="86" align="right" />
          <el-table-column prop="receivedQuantity" label="实入数量" width="86" align="right" />
          <el-table-column label="单价" width="90" align="right">
            <template #default="{ row }">{{ Number(row.unitPrice || 0).toFixed(2) }}</template>
          </el-table-column>
          <el-table-column label="金额" width="100" align="right">
            <template #default="{ row }">{{ formatMoney(row.amount) }}</template>
          </el-table-column>
        </el-table>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="currentDetail" type="primary" @click="openPrintFromDetail">打印入库单</el-button>
      </template>
    </el-dialog>

    <!-- 确认入库弹窗 -->
    <el-dialog v-model="confirmVisible" title="确认入库" width="460px" destroy-on-close>
      <el-alert
        type="info"
        :closable="false"
        style="margin-bottom: 16px"
        title="确认后将直接增加实时库存（在库量与可用量）并写入入库流水。"
      />
      <el-form :model="confirmForm" label-width="92px">
        <el-form-item label="入库单号">
          <el-input :model-value="confirmTarget?.orderNumber || ''" disabled />
        </el-form-item>
        <el-form-item label="上架库位">
          <el-input v-model.trim="confirmForm.locationCode" placeholder="默认 A-01-01" />
        </el-form-item>
        <el-form-item label="入库批次">
          <el-input v-model.trim="confirmForm.batchNumber" placeholder="留空按日期自动生成" />
        </el-form-item>
        <el-form-item label="有效期至">
          <el-date-picker
            v-model="confirmForm.expiryDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选填（效期管控物资建议填写）"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="confirmVisible = false">取消</el-button>
        <el-button type="primary" :loading="confirming" @click="submitConfirm">确认入库</el-button>
      </template>
    </el-dialog>

    <!-- 打印预览弹窗 -->
    <PrintOrderDialog
      v-model="printVisible"
      title="物资入库单"
      order-type="INBOUND"
      :order-no="printData?.orderNumber || ''"
      :warehouse-name="printData?.warehouseName || ''"
      :owner-name="printData?.ownerName || ''"
      :order-time="printData?.createTime || ''"
      :status="statusLabel(printData?.status)"
      :remark="printData?.remarks || ''"
      :extra-fields="printExtraFields"
      :items="printItems"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import {
  getCargoOwnerOptionsApi,
  getProductOptionsApi,
  getWarehouseOptionsApi,
  type CargoOwnerItem,
  type ProductItem,
  type WarehouseItem,
} from '../api/basic';
import {
  confirmInboundOrderApi,
  createInboundOrderApi,
  deleteInboundOrderApi,
  getInboundOrderDetailApi,
  listInboundOrdersApi,
  updateInboundOrderApi,
  type InboundOrder,
  type InboundOrderDetail,
} from '../api/inbound';
import PrintOrderDialog, { type PrintOrderItem } from '../components/PrintOrderDialog.vue';

interface EditableLine {
  productId: string;
  expectedQuantity: number;
  unitPrice: number;
  remarks: string;
}

const loading = ref(false);
const saving = ref(false);
const detailLoading = ref(false);
const confirming = ref(false);

const records = ref<InboundOrder[]>([]);
const total = ref(0);
const dateRange = ref<[string, string] | null>(null);

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  keyword: '',
  warehouseId: '',
  ownerId: '',
  productName: '',
  status: '',
});

const warehouseOptions = ref<WarehouseItem[]>([]);
const ownerOptions = ref<CargoOwnerItem[]>([]);
const productOptions = ref<ProductItem[]>([]);

const formVisible = ref(false);
const editingId = ref('');
const formRef = ref<FormInstance>();
const form = reactive({
  warehouseId: '',
  ownerId: '',
  orderType: 'PURCHASE',
  sourceNumber: '',
  expectedArrivalTime: '',
  remarks: '',
  items: [] as EditableLine[],
});

const formRules: FormRules = {
  warehouseId: [{ required: true, message: '请选择仓库', trigger: 'change' }],
  ownerId: [{ required: true, message: '请选择货主', trigger: 'change' }],
};

const detailVisible = ref(false);
const currentDetail = ref<InboundOrderDetail | null>(null);

const confirmVisible = ref(false);
const confirmTarget = ref<InboundOrder | null>(null);
const confirmForm = reactive({
  locationCode: 'A-01-01',
  batchNumber: '',
  expiryDate: '',
});

const printVisible = ref(false);
const printData = ref<InboundOrderDetail | null>(null);

const formTotalQty = computed(() =>
  form.items.reduce((sum, item) => sum + (Number(item.expectedQuantity) || 0), 0),
);
const formTotalAmount = computed(() =>
  form.items.reduce(
    (sum, item) => sum + (Number(item.expectedQuantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  ),
);

const printExtraFields = computed(() => [
  { label: '入库类型', value: orderTypeLabel(printData.value?.orderType) },
  { label: '来源单号', value: printData.value?.sourceNumber || '-' },
  { label: '制单人', value: printData.value?.createBy || '-' },
]);

const printItems = computed<PrintOrderItem[]>(() =>
  (printData.value?.items || []).map((item) => ({
    productCode: item.productCode,
    productName: item.productName || '-',
    productSpec: item.productSpec,
    unit: item.unit,
    quantity: Number(item.receivedQuantity ?? item.expectedQuantity ?? 0),
    unitPrice: Number(item.unitPrice ?? 0),
    amount: Number(item.amount ?? 0),
  })),
);

function formatMoney(val?: number): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
  }).format(Number(val) || 0);
}

function orderTypeLabel(type?: string): string {
  const map: Record<string, string> = {
    PURCHASE: '采购入库',
    RETURN: '退货入库',
    TRANSFER: '调拨入库',
    OTHER: '其他入库',
  };
  return (type && map[type]) || type || '采购入库';
}

function statusLabel(status?: string): string {
  if (status === 'COMPLETED') return '已入库';
  if (status === 'PENDING') return '待入库';
  return status || '-';
}

function statusType(status?: string): 'success' | 'warning' | 'info' {
  if (status === 'COMPLETED') return 'success';
  if (status === 'PENDING') return 'warning';
  return 'info';
}

async function loadOptions(): Promise<void> {
  const [warehouses, owners, products] = await Promise.all([
    getWarehouseOptionsApi().catch(() => []),
    getCargoOwnerOptionsApi().catch(() => []),
    getProductOptionsApi().catch(() => []),
  ]);
  warehouseOptions.value = warehouses;
  ownerOptions.value = owners;
  productOptions.value = products;
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listInboundOrdersApi({
      pageNo: query.pageNo,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      warehouseId: query.warehouseId || undefined,
      ownerId: query.ownerId || undefined,
      productName: query.productName || undefined,
      status: query.status || undefined,
      startTime: dateRange.value?.[0] ? `${dateRange.value[0]} 00:00:00` : undefined,
      endTime: dateRange.value?.[1] ? `${dateRange.value[1]} 23:59:59` : undefined,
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
  query.keyword = '';
  query.warehouseId = '';
  query.ownerId = '';
  query.productName = '';
  query.status = '';
  dateRange.value = null;
  loadList();
}

function addLine(): void {
  form.items.push({ productId: '', expectedQuantity: 1, unitPrice: 0, remarks: '' });
}

function removeLine(index: number): void {
  form.items.splice(index, 1);
}

function onProductChange(row: EditableLine): void {
  const matched = productOptions.value.find((p) => p.id === row.productId);
  if (matched && matched.unitPrice !== undefined && matched.unitPrice !== null) {
    row.unitPrice = Number(matched.unitPrice) || 0;
  }
}

function openCreate(): void {
  editingId.value = '';
  form.warehouseId = warehouseOptions.value[0]?.id || '';
  form.ownerId = ownerOptions.value[0]?.id || '';
  form.orderType = 'PURCHASE';
  form.sourceNumber = '';
  form.expectedArrivalTime = '';
  form.remarks = '';
  form.items = [{ productId: '', expectedQuantity: 1, unitPrice: 0, remarks: '' }];
  formVisible.value = true;
}

async function openEdit(row: InboundOrder): Promise<void> {
  try {
    const detail = await getInboundOrderDetailApi(row.id);
    editingId.value = detail.id;
    form.warehouseId = detail.warehouseId;
    form.ownerId = detail.ownerId;
    form.orderType = detail.orderType || 'PURCHASE';
    form.sourceNumber = detail.sourceNumber || '';
    form.expectedArrivalTime = detail.expectedArrivalTime || '';
    form.remarks = detail.remarks || '';
    form.items = (detail.items || []).map((item) => ({
      productId: item.productId,
      expectedQuantity: Number(item.expectedQuantity) || 1,
      unitPrice: Number(item.unitPrice) || 0,
      remarks: item.remarks || '',
    }));
    if (!form.items.length) {
      addLine();
    }
    formVisible.value = true;
  } catch {
    // 拦截器已提示
  }
}

async function submitForm(): Promise<void> {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  const validItems = form.items.filter((item) => item.productId && item.expectedQuantity > 0);
  if (!validItems.length) {
    ElMessage.warning('请至少添加一条有效的入库物资明细');
    return;
  }

  saving.value = true;
  try {
    const payload = {
      warehouseId: form.warehouseId,
      ownerId: form.ownerId,
      orderType: form.orderType,
      sourceNumber: form.sourceNumber || undefined,
      expectedArrivalTime: form.expectedArrivalTime || undefined,
      remarks: form.remarks || undefined,
      items: validItems.map((item) => ({
        productId: item.productId,
        expectedQuantity: item.expectedQuantity,
        unitPrice: item.unitPrice,
        remarks: item.remarks || undefined,
      })),
    };
    if (editingId.value) {
      await updateInboundOrderApi(editingId.value, payload);
      ElMessage.success('入库单已更新');
    } else {
      await createInboundOrderApi(payload);
      ElMessage.success('入库单已创建');
    }
    formVisible.value = false;
    await loadList();
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false;
  }
}

async function openDetail(row: InboundOrder): Promise<void> {
  detailVisible.value = true;
  detailLoading.value = true;
  currentDetail.value = null;
  try {
    currentDetail.value = await getInboundOrderDetailApi(row.id);
  } catch {
    detailVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
}

function openConfirm(row: InboundOrder): void {
  confirmTarget.value = row;
  confirmForm.locationCode = 'A-01-01';
  confirmForm.batchNumber = '';
  confirmForm.expiryDate = '';
  confirmVisible.value = true;
}

async function submitConfirm(): Promise<void> {
  if (!confirmTarget.value) return;
  confirming.value = true;
  try {
    await confirmInboundOrderApi(confirmTarget.value.id, {
      locationCode: confirmForm.locationCode || undefined,
      batchNumber: confirmForm.batchNumber || undefined,
      expiryDate: confirmForm.expiryDate || undefined,
    });
    ElMessage.success('入库确认成功，库存与流水已同步更新');
    confirmVisible.value = false;
    await loadList();
  } catch {
    // 拦截器已提示
  } finally {
    confirming.value = false;
  }
}

async function openPrint(row: InboundOrder): Promise<void> {
  try {
    printData.value = await getInboundOrderDetailApi(row.id);
    printVisible.value = true;
  } catch {
    // 拦截器已提示
  }
}

function openPrintFromDetail(): void {
  if (!currentDetail.value) return;
  printData.value = currentDetail.value;
  printVisible.value = true;
}

async function handleDelete(row: InboundOrder): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除入库单「${row.orderNumber}」吗？`, '删除确认', {
      type: 'warning',
    });
    await deleteInboundOrderApi(row.id);
    ElMessage.success('入库单已删除');
    await loadList();
  } catch {
    // 用户取消或接口报错
  }
}

onMounted(async () => {
  await loadOptions();
  await loadList();
});
</script>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 16px;
}

.items-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 10px;
}

.items-total {
  margin-top: 12px;
  text-align: right;
  font-size: 13px;
  color: #475569;
}

.items-total b {
  color: #182334;
  font-size: 15px;
}
</style>
