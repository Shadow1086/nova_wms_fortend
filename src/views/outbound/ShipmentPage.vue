<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>发货管理</h1>
        <p>支持一单多包拆分打包、承运商运单登记，以及交接发货时幂等实扣库存并写入出库流水</p>
      </div>
      <el-button type="primary" @click="openCreateDialog">＋ 新建包裹（一单多包）</el-button>
    </div>

    <div class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model="query.keyword"
            clearable
            placeholder="包裹号 / 出库单号 / 运单号 / 联系人"
            style="width: 240px"
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 150px">
            <el-option label="已打包待交接" value="PACKED" />
            <el-option label="已交接发货" value="SHIPPED" />
          </el-select>
          <el-button type="primary" native-type="submit">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="shipments" row-key="id" stripe>
        <el-table-column prop="shipmentNo" label="包裹号" min-width="175" fixed="left" />
        <el-table-column prop="orderNo" label="关联出库单" min-width="175">
          <template #default="{ row }">{{ row.orderNo || row.orderId || '-' }}</template>
        </el-table-column>
        <el-table-column prop="carrierId" label="承运商" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.carrierId || '-' }}</template>
        </el-table-column>
        <el-table-column prop="trackingNo" label="运单号" min-width="145" show-overflow-tooltip>
          <template #default="{ row }">{{ row.trackingNo || '-' }}</template>
        </el-table-column>
        <el-table-column prop="packageCount" label="包裹件数" width="88" align="right">
          <template #default="{ row }">{{ row.packageCount ?? calcShipmentQty(row) }}</template>
        </el-table-column>
        <el-table-column label="箱内商品明细" min-width="240">
          <template #default="{ row }">
            <div v-if="row.items?.length" class="pkg-items-list">
              <el-tag
                v-for="(item, idx) in row.items"
                :key="`${item.skuId}-${idx}`"
                size="small"
                effect="plain"
              >
                {{ item.productName || item.productCode }} × {{ item.quantity }}
              </el-tag>
            </div>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="112" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'SHIPPED' ? 'success' : 'warning'" effect="light">
              {{ row.status === 'SHIPPED' ? '已交接发货' : row.status === 'PACKED' ? '已打包待交接' : row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="actualDeparture" label="实际发货时间" width="168">
          <template #default="{ row }">{{ formatTime(row.actualDeparture) }}</template>
        </el-table-column>
        <el-table-column prop="contact" label="联系人" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.contact || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'PACKED'"
              link
              type="success"
              :loading="handoverBusyId === row.id"
              @click="handleHandover(row)"
            >
              确认发货交接
            </el-button>
            <span v-else class="shipped-done-text">已完成交接</span>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无发货包裹记录" :image-size="72" />
        </template>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pageNo"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadShipments"
        />
      </div>
    </div>

    <!-- 新建包裹弹窗（支持一单多包） -->
    <el-dialog
      v-model="createVisible"
      title="新建发货包裹（支持一单多包）"
      width="900px"
      top="4vh"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form :model="pkgForm" label-width="96px">
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="选择出库单" required>
              <el-select
                v-model="pkgForm.orderId"
                filterable
                placeholder="请选择已分配 / 已拣货 / 短拣 / 部分发货的出库单"
                style="width: 100%"
                :loading="orderOptionsLoading"
                @change="handleSelectOrder"
              >
                <el-option
                  v-for="o in packableOrders"
                  :key="o.id"
                  :label="`${o.orderNo} | ${o.warehouseName || '-'} | ${o.ownerName || '-'} | 状态:${getOrderStatusLabel(o.status)} | 共${o.totalQuantity ?? 0}件`"
                  :value="o.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="承运商">
              <el-select
                v-model="pkgForm.carrierId"
                filterable
                allow-create
                clearable
                placeholder="请选择或输入承运商"
                style="width: 100%"
              >
                <el-option label="顺丰速运" value="顺丰速运" />
                <el-option label="京东物流" value="京东物流" />
                <el-option label="中通快递" value="中通快递" />
                <el-option label="德邦物流" value="德邦物流" />
                <el-option label="跨越速运" value="跨越速运" />
                <el-option label="自提/专车" value="自提/专车" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="运单号">
              <el-input v-model="pkgForm.trackingNo" placeholder="请输入快递/物流运单号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发货方式">
              <el-select v-model="pkgForm.shipmentType" style="width: 100%">
                <el-option label="快递发货 (EXPRESS)" value="EXPRESS" />
                <el-option label="快运物流 (LOGISTICS)" value="LOGISTICS" />
                <el-option label="专车配送 (TRUCK)" value="TRUCK" />
                <el-option label="客户自提 (SELF_PICKUP)" value="SELF_PICKUP" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="收货联系人">
              <el-input v-model="pkgForm.contact" placeholder="收货人及联系方式" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="收货地址">
              <el-input v-model="pkgForm.toAddress" placeholder="请输入收货地址" />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="pack-items-header">
          <div>
            <strong>本包裹装箱商品</strong>
            <span v-if="selectedOrderDetail" class="pack-items-tip">
              该单已建 {{ selectedOrderDetail.shipments?.length || 0 }} 个包裹，剩余可打包
              <b>{{ totalRemainingPackable }}</b> 件；可分多次拆包提交
            </span>
          </div>
          <div v-if="packRows.length" class="pack-quick-btns">
            <el-button size="small" plain @click="fillAllRemaining">全部装入本包</el-button>
            <el-button size="small" plain @click="clearPackQuantities">清空数量</el-button>
          </div>
        </div>

        <el-table
          v-loading="orderDetailLoading"
          :data="packRows"
          border
          size="small"
          max-height="300"
        >
          <el-table-column prop="productCode" label="物资编码" width="120" show-overflow-tooltip>
            <template #default="{ row }">{{ row.productCode || '-' }}</template>
          </el-table-column>
          <el-table-column prop="productName" label="物资名称" min-width="150" show-overflow-tooltip />
          <el-table-column prop="targetQty" label="可发上限" width="84" align="right" />
          <el-table-column prop="packedQuantity" label="已打包" width="76" align="right" />
          <el-table-column prop="remainingQty" label="剩余可包" width="84" align="right">
            <template #default="{ row }">
              <strong :class="{ 'remain-positive': row.remainingQty > 0 }">
                {{ row.remainingQty }}
              </strong>
            </template>
          </el-table-column>
          <el-table-column label="本包数量" width="145" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="row.packQuantity"
                :min="0"
                :max="row.remainingQty"
                :step="1"
                :precision="0"
                :disabled="row.remainingQty <= 0"
                size="small"
                controls-position="right"
                style="width: 112px"
              />
            </template>
          </el-table-column>
          <template #empty>
            <el-empty
              :description="pkgForm.orderId ? '该出库单暂无可打包商品' : '请先选择出库单'"
              :image-size="60"
            />
          </template>
        </el-table>

        <div v-if="packRows.length" class="pack-footer-summary">
          <span>本包商品种类：<b>{{ currentPackageSkuCount }}</b></span>
          <span>本包合计件数：<b>{{ currentPackageTotalQty }}</b></span>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="createVisible = false">关闭</el-button>
        <el-button
          type="primary"
          plain
          :loading="createSaving"
          :disabled="currentPackageTotalQty <= 0"
          @click="submitCreateShipment(true)"
        >
          创建并继续拆下一包
        </el-button>
        <el-button
          type="primary"
          :loading="createSaving"
          :disabled="currentPackageTotalQty <= 0"
          @click="submitCreateShipment(false)"
        >
          确认创建包裹
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  getOutboundOrderDetail,
  listOutboundOrders,
  type OutboundOrderDetailVo,
  type OutboundOrderVo,
} from '../../api/outbound';
import {
  createShipment,
  handoverShipment,
  listShipments,
  type ShipmentVo,
} from '../../api/shipments';

interface PackableItemRow {
  orderItemId: string;
  skuId: string;
  productCode?: string;
  productName?: string;
  targetQty: number;
  packedQuantity: number;
  remainingQty: number;
  packQuantity: number;
}

const packableStatuses = new Set(['ALLOCATED', 'PICKED', 'SHORT_PICKED', 'PARTIAL_SHIPPED']);

const orderStatusLabelMap: Record<string, string> = {
  PENDING: '待分配',
  ALLOCATED: '已分配',
  PICKED: '已拣货',
  SHORT_PICKED: '短拣',
  PARTIAL_SHIPPED: '部分发货',
  SHIPPED: '已发货',
  CANCELLED: '已取消',
};

function getOrderStatusLabel(status: string): string {
  return orderStatusLabelMap[status] || status || '-';
}

function formatTime(val?: string | null): string {
  if (!val) return '-';
  return String(val).replace('T', ' ').slice(0, 19);
}

function calcShipmentQty(row: ShipmentVo): number {
  return (row.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

// 列表状态
const loading = ref(false);
const shipments = ref<ShipmentVo[]>([]);
const pageNo = ref(1);
const pageSize = ref(10);
const total = ref(0);
const handoverBusyId = ref<string | null>(null);

const query = reactive({
  keyword: '',
  status: '',
});

// 新建包裹状态
const createVisible = ref(false);
const createSaving = ref(false);
const orderOptionsLoading = ref(false);
const orderDetailLoading = ref(false);
const packableOrders = ref<OutboundOrderVo[]>([]);
const selectedOrderDetail = ref<OutboundOrderDetailVo | null>(null);
const packRows = ref<PackableItemRow[]>([]);

const pkgForm = reactive({
  orderId: '',
  carrierId: '顺丰速运',
  trackingNo: '',
  shipmentType: 'EXPRESS',
  contact: '',
  toAddress: '',
});

const totalRemainingPackable = computed(() =>
  packRows.value.reduce((sum, row) => sum + row.remainingQty, 0),
);

const currentPackageSkuCount = computed(
  () => packRows.value.filter((row) => row.packQuantity > 0).length,
);

const currentPackageTotalQty = computed(() =>
  packRows.value.reduce((sum, row) => sum + (Number(row.packQuantity) || 0), 0),
);

async function loadShipments() {
  loading.value = true;
  try {
    const res = await listShipments({
      pageNo: pageNo.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
    });
    shipments.value = res?.records || [];
    total.value = res?.total || 0;
  } catch {
    // request.ts 已提示
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  pageNo.value = 1;
  void loadShipments();
}

function handleReset() {
  query.keyword = '';
  query.status = '';
  pageNo.value = 1;
  void loadShipments();
}

async function loadPackableOrders() {
  orderOptionsLoading.value = true;
  try {
    const res = await listOutboundOrders({ pageNo: 1, pageSize: 200 });
    packableOrders.value = (res?.records || []).filter((o) => packableStatuses.has(o.status));
  } catch {
    packableOrders.value = [];
  } finally {
    orderOptionsLoading.value = false;
  }
}

async function openCreateDialog() {
  pkgForm.orderId = '';
  pkgForm.carrierId = '顺丰速运';
  pkgForm.trackingNo = '';
  pkgForm.shipmentType = 'EXPRESS';
  pkgForm.contact = '';
  pkgForm.toAddress = '';
  selectedOrderDetail.value = null;
  packRows.value = [];
  createVisible.value = true;
  await loadPackableOrders();
}

async function handleSelectOrder(orderId: string) {
  selectedOrderDetail.value = null;
  packRows.value = [];
  if (!orderId) return;

  orderDetailLoading.value = true;
  try {
    const detail = await getOutboundOrderDetail(orderId);
    selectedOrderDetail.value = detail;
    const contactParts = [detail.consignee, detail.contact].filter(Boolean);
    pkgForm.contact = contactParts.join(' / ');
    pkgForm.toAddress = detail.shippingAddress || '';
    packRows.value = (detail.items || []).map((item) => {
      const picked = Number(item.pickedQuantity) || 0;
      const allocated = Number(item.allocatedQuantity) || 0;
      const packed = Number(item.packedQuantity) || 0;
      const targetQty = picked > 0 ? picked : allocated;
      const remainingQty = Math.max(0, targetQty - packed);
      return {
        orderItemId: item.id,
        skuId: item.skuId,
        productCode: item.productCode,
        productName: item.productName,
        targetQty,
        packedQuantity: packed,
        remainingQty,
        packQuantity: remainingQty,
      };
    });
  } catch {
    // request.ts 已提示
  } finally {
    orderDetailLoading.value = false;
  }
}

function fillAllRemaining() {
  for (const row of packRows.value) {
    row.packQuantity = row.remainingQty;
  }
}

function clearPackQuantities() {
  for (const row of packRows.value) {
    row.packQuantity = 0;
  }
}

async function submitCreateShipment(continueNext: boolean) {
  if (!pkgForm.orderId) {
    ElMessage.warning('请先选择出库单');
    return;
  }
  const items = packRows.value
    .filter((row) => Number(row.packQuantity) > 0)
    .map((row) => ({
      orderItemId: row.orderItemId,
      skuId: row.skuId,
      quantity: Number(row.packQuantity),
    }));
  if (!items.length) {
    ElMessage.warning('请至少为一项商品输入大于 0 的本包数量');
    return;
  }

  createSaving.value = true;
  try {
    const created = await createShipment({
      orderId: pkgForm.orderId,
      carrierId: pkgForm.carrierId?.trim() || undefined,
      trackingNo: pkgForm.trackingNo.trim() || undefined,
      shipmentType: pkgForm.shipmentType || undefined,
      contact: pkgForm.contact.trim() || undefined,
      toAddress: pkgForm.toAddress.trim() || undefined,
      items,
    });
    ElMessage.success(`包裹 ${created.shipmentNo || ''} 创建成功`);
    await loadShipments();
    if (continueNext) {
      pkgForm.trackingNo = '';
      await handleSelectOrder(pkgForm.orderId);
      if (totalRemainingPackable.value <= 0) {
        ElMessage.info('该出库单所有可发商品均已打包完成');
        createVisible.value = false;
      }
    } else {
      createVisible.value = false;
    }
  } catch {
    // request.ts 已提示
  } finally {
    createSaving.value = false;
  }
}

async function handleHandover(row: ShipmentVo) {
  const confirmed = await ElMessageBox.confirm(
    `确认对包裹 ${row.shipmentNo} 执行发货交接？交接后将实扣对应在库库存与已分配库存，并自动写入 OUTBOUND 出库流水。`,
    '确认发货交接',
    { type: 'warning', confirmButtonText: '确认交接发货', cancelButtonText: '取消' },
  ).then(
    () => true,
    () => false,
  );
  if (!confirmed) return;

  handoverBusyId.value = row.id;
  try {
    await handoverShipment(row.id);
    ElMessage.success(`包裹 ${row.shipmentNo} 已完成交接发货，库存及出库流水已同步扣减`);
    await loadShipments();
  } catch {
    // request.ts 已提示
  } finally {
    handoverBusyId.value = null;
  }
}

onMounted(async () => {
  await loadShipments();
});
</script>

<style scoped>
.pkg-items-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.shipped-done-text {
  color: #16a34a;
  font-size: 12px;
}

.pack-items-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin: 8px 0 10px;
}

.pack-items-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #6b7280;
}

.pack-items-tip b {
  color: #2864ff;
}

.pack-quick-btns {
  display: flex;
  gap: 8px;
}

.remain-positive {
  color: #2864ff;
}

.pack-footer-summary {
  display: flex;
  justify-content: flex-end;
  gap: 24px;
  margin-top: 12px;
  padding: 10px 14px;
  background: #f8fafd;
  border: 1px solid #e7edf5;
  border-radius: 6px;
  font-size: 13px;
  color: #4b5563;
}

.pack-footer-summary b {
  color: #182334;
  font-size: 15px;
}
</style>
