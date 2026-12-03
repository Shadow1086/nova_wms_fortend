<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>出库单管理</h1>
        <p>管理出库单、FEFO 效期优先分配占位、取消释放与标准出库单打印</p>
      </div>
      <el-button type="primary" @click="openCreateDialog">＋ 新建出库单</el-button>
    </div>

    <div class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model="query.keyword"
            clearable
            placeholder="出库单号 / 来源单号 / 收货人"
            style="width: 220px"
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.warehouseId" clearable placeholder="全部仓库" style="width: 140px">
            <el-option
              v-for="w in warehouseOptions"
              :key="w.id"
              :label="w.warehouseName"
              :value="w.id"
            />
          </el-select>
          <el-select v-model="query.ownerId" clearable placeholder="全部货主" style="width: 150px">
            <el-option
              v-for="o in ownerOptions"
              :key="o.id"
              :label="o.ownerName"
              :value="o.id"
            />
          </el-select>
          <el-select v-model="query.categoryId" clearable placeholder="物资类别" style="width: 140px">
            <el-option
              v-for="c in categoryOptions"
              :key="c.id"
              :label="c.categoryName"
              :value="c.id"
            />
          </el-select>
          <el-input
            v-model="query.productName"
            clearable
            placeholder="物资名称"
            style="width: 140px"
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 130px">
            <el-option
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 240px"
          />
          <el-button type="primary" native-type="submit">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="orders" row-key="id" stripe>
        <el-table-column prop="orderNo" label="出库单号" min-width="185" fixed="left">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.id)">{{ row.orderNo }}</el-button>
          </template>
        </el-table-column>
        <el-table-column prop="warehouseName" label="仓库" min-width="115" show-overflow-tooltip>
          <template #default="{ row }">{{ row.warehouseName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="ownerName" label="货主" min-width="125" show-overflow-tooltip>
          <template #default="{ row }">{{ row.ownerName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="orderType" label="出库类型" width="100">
          <template #default="{ row }">{{ formatOrderType(row.orderType) }}</template>
        </el-table-column>
        <el-table-column prop="consignee" label="收货人" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.consignee || '-' }}</template>
        </el-table-column>
        <el-table-column prop="totalQuantity" label="总数量" width="90" align="right">
          <template #default="{ row }">{{ row.totalQuantity ?? 0 }}</template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="总金额 (元)" width="120" align="right">
          <template #default="{ row }">{{ formatMoney(row.totalAmount) }}</template>
        </el-table-column>
        <el-table-column prop="waveNo" label="波次号" min-width="155" show-overflow-tooltip>
          <template #default="{ row }">{{ row.waveNo || '-' }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusMeta(row.status).tagType" effect="light">
              {{ getStatusMeta(row.status).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="168">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="310" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.id)">详情</el-button>
            <el-button
              v-if="row.status === 'PENDING'"
              link
              type="primary"
              :disabled="actionBusyId === row.id"
              @click="openEditDialog(row)"
            >
              编辑
            </el-button>
            <el-button
              v-if="row.status === 'PENDING'"
              link
              type="success"
              :loading="actionBusyId === row.id"
              @click="handleAllocate(row)"
            >
              分配库存
            </el-button>
            <el-button
              v-if="row.status === 'PENDING' || row.status === 'ALLOCATED'"
              link
              type="warning"
              :loading="actionBusyId === row.id"
              @click="handleCancel(row)"
            >
              取消释放
            </el-button>
            <el-button
              link
              type="primary"
              :loading="printLoadingId === row.id"
              @click="handlePrint(row.id)"
            >
              打印
            </el-button>
            <el-button
              v-if="row.status === 'PENDING' || row.status === 'CANCELLED'"
              link
              type="danger"
              :loading="actionBusyId === row.id"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无符合条件的出库单" :image-size="72" />
        </template>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pageNo"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadOrders"
        />
      </div>
    </div>

    <!-- 新建 / 编辑出库单弹窗 -->
    <el-dialog
      v-model="formVisible"
      :title="editingId ? '编辑出库单' : '新建出库单'"
      width="920px"
      top="4vh"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        v-loading="formLoading"
        :model="form"
        :rules="formRules"
        label-width="96px"
      >
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="出库仓库" prop="warehouseId">
              <el-select v-model="form.warehouseId" placeholder="请选择仓库" style="width: 100%">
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
            <el-form-item label="所属货主" prop="ownerId">
              <el-select
                v-model="form.ownerId"
                placeholder="请选择货主"
                style="width: 100%"
                @change="handleFormOwnerChange"
              >
                <el-option
                  v-for="o in ownerOptions"
                  :key="o.id"
                  :label="o.ownerName"
                  :value="o.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="出库类型" prop="orderType">
              <el-select v-model="form.orderType" placeholder="请选择出库类型" style="width: 100%">
                <el-option label="销售出库" value="SALES" />
                <el-option label="调拨出库" value="TRANSFER" />
                <el-option label="领用出库" value="REQUISITION" />
                <el-option label="退货出库" value="RETURN" />
                <el-option label="其他出库" value="OTHER" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源单号" prop="orderSourceNo">
              <el-input v-model="form.orderSourceNo" placeholder="选填，如销售订单号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="收货人" prop="consignee">
              <el-input v-model="form.consignee" placeholder="请输入收货人姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系方式" prop="contact">
              <el-input v-model="form.contact" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="预计发货" prop="expectedShipTime">
              <el-date-picker
                v-model="form.expectedShipTime"
                type="datetime"
                placeholder="选择预计发货时间"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="收货地址" prop="shippingAddress">
              <el-input v-model="form.shippingAddress" placeholder="请输入收货地址" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="选填备注" />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="items-section-head">
          <div class="items-section-title">
            <strong>商品明细</strong>
            <span class="items-section-tip">选择物资后自动回填参考单价，系统提交时将实时校验可用库存</span>
          </div>
          <el-button type="primary" plain size="small" @click="addItemRow">＋ 添加商品</el-button>
        </div>

        <el-table :data="form.items" border size="small" class="form-items-table">
          <el-table-column type="index" label="#" width="46" align="center" />
          <el-table-column label="选择物资" min-width="250">
            <template #default="{ row }">
              <el-select
                v-model="row.skuId"
                filterable
                placeholder="请选择物资"
                style="width: 100%"
                @change="handleSelectProduct(row)"
              >
                <el-option
                  v-for="p in availableProductOptions"
                  :key="p.id"
                  :label="`${p.productCode ? `[${p.productCode}] ` : ''}${p.productName}${p.productSpec ? ` (${p.productSpec})` : ''}`"
                  :value="p.id"
                >
                  <div class="product-option-row">
                    <span>{{ p.productCode ? `[${p.productCode}] ` : '' }}{{ p.productName }}</span>
                    <span class="product-option-price">¥{{ formatMoney(p.unitPrice) }}</span>
                  </div>
                </el-option>
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="单位" width="68" align="center">
            <template #default="{ row }">{{ getProductUnit(row.skuId) }}</template>
          </el-table-column>
          <el-table-column label="出库数量" width="140" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="row.expectedQuantity"
                :min="1"
                :max="999999"
                :step="1"
                :precision="0"
                size="small"
                controls-position="right"
                style="width: 112px"
              />
            </template>
          </el-table-column>
          <el-table-column label="单价 (元)" width="140" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="row.unitPrice"
                :min="0"
                :max="9999999"
                :precision="2"
                :step="1"
                size="small"
                controls-position="right"
                style="width: 112px"
              />
            </template>
          </el-table-column>
          <el-table-column label="小计 (元)" width="115" align="right">
            <template #default="{ row }">
              <strong>{{ formatMoney((row.expectedQuantity || 0) * (row.unitPrice || 0)) }}</strong>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="70" align="center">
            <template #default="{ $index }">
              <el-button
                link
                type="danger"
                :disabled="form.items.length <= 1"
                @click="removeItemRow($index)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="form-totals-bar">
          <span>明细行数：<b>{{ form.items.length }}</b></span>
          <span>合计数量：<b>{{ formTotalQuantity }}</b></span>
          <span>合计金额：<b>¥{{ formatMoney(formTotalAmount) }}</b></span>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="formSaving" @click="submitForm">
          {{ editingId ? '保存修改' : '确认创建' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 出库单详情抽屉 -->
    <el-drawer
      v-model="detailVisible"
      title="出库单详情"
      size="min(940px, 95vw)"
      destroy-on-close
    >
      <div v-loading="detailLoading" class="drawer-body">
        <template v-if="detailData">
          <div class="detail-top-bar">
            <div class="detail-order-title">
              <span class="detail-order-no">{{ detailData.orderNo }}</span>
              <el-tag :type="getStatusMeta(detailData.status).tagType" effect="light">
                {{ getStatusMeta(detailData.status).label }}
              </el-tag>
            </div>
            <div class="detail-top-actions">
              <el-button
                v-if="detailData.status === 'PENDING'"
                type="success"
                size="small"
                :loading="actionBusyId === detailData.id"
                @click="handleAllocate(detailData)"
              >
                FEFO 分配库存
              </el-button>
              <el-button
                v-if="detailData.status === 'PENDING' || detailData.status === 'ALLOCATED'"
                type="warning"
                plain
                size="small"
                :loading="actionBusyId === detailData.id"
                @click="handleCancel(detailData)"
              >
                取消释放
              </el-button>
              <el-button type="primary" plain size="small" @click="openPrintFromDetail(detailData)">
                打印出库单
              </el-button>
            </div>
          </div>

          <el-descriptions :column="3" border size="small" class="detail-descriptions">
            <el-descriptions-item label="所属仓库">{{ detailData.warehouseName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="所属货主">{{ detailData.ownerName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="出库类型">{{ formatOrderType(detailData.orderType) }}</el-descriptions-item>
            <el-descriptions-item label="来源单号">{{ detailData.orderSourceNo || '-' }}</el-descriptions-item>
            <el-descriptions-item label="关联波次">{{ detailData.waveNo || '未组波' }}</el-descriptions-item>
            <el-descriptions-item label="制单人">{{ detailData.createBy || '-' }}</el-descriptions-item>
            <el-descriptions-item label="收货人">{{ detailData.consignee || '-' }}</el-descriptions-item>
            <el-descriptions-item label="联系方式">{{ detailData.contact || '-' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatTime(detailData.createTime) }}</el-descriptions-item>
            <el-descriptions-item label="总数量 / 总金额">
              {{ detailData.totalQuantity ?? 0 }} 件 / ¥{{ formatMoney(detailData.totalAmount) }}
            </el-descriptions-item>
            <el-descriptions-item label="预计发货">{{ formatTime(detailData.expectedShipTime) }}</el-descriptions-item>
            <el-descriptions-item label="实际发货">{{ formatTime(detailData.actualShipTime) }}</el-descriptions-item>
            <el-descriptions-item label="收货地址" :span="3">
              {{ detailData.shippingAddress || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="备注" :span="3">
              {{ detailData.remark || '无' }}
            </el-descriptions-item>
          </el-descriptions>

          <h3 class="detail-section-title">商品明细 ({{ detailData.items?.length || 0 }})</h3>
          <el-table :data="detailData.items || []" border size="small" class="detail-table">
            <el-table-column prop="productCode" label="物资编码" width="120" show-overflow-tooltip>
              <template #default="{ row }">{{ row.productCode || '-' }}</template>
            </el-table-column>
            <el-table-column prop="productName" label="物资名称" min-width="140" show-overflow-tooltip />
            <el-table-column prop="categoryName" label="类别" width="100" show-overflow-tooltip>
              <template #default="{ row }">{{ row.categoryName || '-' }}</template>
            </el-table-column>
            <el-table-column prop="expectedQuantity" label="应发" width="68" align="right" />
            <el-table-column prop="allocatedQuantity" label="已分配" width="72" align="right">
              <template #default="{ row }">{{ row.allocatedQuantity ?? 0 }}</template>
            </el-table-column>
            <el-table-column prop="pickedQuantity" label="已拣" width="68" align="right">
              <template #default="{ row }">{{ row.pickedQuantity ?? 0 }}</template>
            </el-table-column>
            <el-table-column prop="packedQuantity" label="已打包" width="72" align="right">
              <template #default="{ row }">{{ row.packedQuantity ?? 0 }}</template>
            </el-table-column>
            <el-table-column prop="unitPrice" label="单价" width="88" align="right">
              <template #default="{ row }">{{ formatMoney(row.unitPrice) }}</template>
            </el-table-column>
            <el-table-column prop="amount" label="金额" width="96" align="right">
              <template #default="{ row }">{{ formatMoney(row.amount) }}</template>
            </el-table-column>
          </el-table>

          <h3 class="detail-section-title">
            FEFO 库存分配明细 ({{ detailData.allocations?.length || 0 }})
          </h3>
          <el-table :data="detailData.allocations || []" border size="small" class="detail-table">
            <el-table-column prop="productCode" label="物资编码" width="125" show-overflow-tooltip>
              <template #default="{ row }">{{ row.productCode || '-' }}</template>
            </el-table-column>
            <el-table-column prop="productName" label="物资名称" min-width="150" show-overflow-tooltip />
            <el-table-column prop="locationCode" label="库位" width="110">
              <template #default="{ row }">{{ row.locationCode || '-' }}</template>
            </el-table-column>
            <el-table-column prop="batchNumber" label="批次号" min-width="130" show-overflow-tooltip>
              <template #default="{ row }">{{ row.batchNumber || '-' }}</template>
            </el-table-column>
            <el-table-column prop="allocatedQuantity" label="分配量" width="82" align="right" />
            <el-table-column prop="pickedQuantity" label="拣货量" width="82" align="right">
              <template #default="{ row }">{{ row.pickedQuantity ?? 0 }}</template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="96" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="getStatusMeta(row.status || '').tagType">
                  {{ getStatusMeta(row.status || '').label }}
                </el-tag>
              </template>
            </el-table-column>
            <template #empty>
              <span class="empty-inline-tip">尚未进行 FEFO 库存分配</span>
            </template>
          </el-table>

          <h3 class="detail-section-title">
            关联发货包裹 / 一单多包 ({{ detailData.shipments?.length || 0 }})
          </h3>
          <el-table :data="detailData.shipments || []" border size="small" class="detail-table">
            <el-table-column prop="shipmentNo" label="包裹号" min-width="165" />
            <el-table-column prop="carrierId" label="承运商" width="105">
              <template #default="{ row }">{{ row.carrierId || '-' }}</template>
            </el-table-column>
            <el-table-column prop="trackingNo" label="运单号" min-width="135" show-overflow-tooltip>
              <template #default="{ row }">{{ row.trackingNo || '-' }}</template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="row.status === 'SHIPPED' ? 'success' : 'warning'">
                  {{ row.status === 'SHIPPED' ? '已交接' : row.status === 'PACKED' ? '已打包' : row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="箱内商品明细" min-width="200">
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
            <el-table-column prop="actualDeparture" label="交接时间" width="155">
              <template #default="{ row }">{{ formatTime(row.actualDeparture) }}</template>
            </el-table-column>
            <template #empty>
              <span class="empty-inline-tip">暂无关联发货包裹</span>
            </template>
          </el-table>
        </template>
      </div>
    </el-drawer>

    <!-- 标准单据打印预览 -->
    <PrintOrderDialog
      v-model="printVisible"
      title="物资出库单"
      :order-no="printData.orderNo"
      :order-type="printData.orderType"
      :warehouse-name="printData.warehouseName"
      :owner-name="printData.ownerName"
      :order-time="printData.orderTime"
      :status="printData.status"
      :remark="printData.remark"
      :extra-fields="printData.extraFields"
      :items="printData.items"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import PrintOrderDialog, {
  type PrintExtraField,
  type PrintOrderItem,
} from '../../components/PrintOrderDialog.vue';
import {
  allocateOutboundOrder,
  cancelOutboundOrder,
  createOutboundOrder,
  deleteOutboundOrder,
  getOutboundOrderDetail,
  listCargoOwnerOptions,
  listCategoryOptions,
  listOutboundOrders,
  listProductOptions,
  listWarehouseOptions,
  updateOutboundOrder,
  type CargoOwnerOption,
  type CategoryOption,
  type OutboundOrderDetailVo,
  type OutboundOrderSavePayload,
  type OutboundOrderVo,
  type ProductOption,
  type WarehouseOption,
} from '../../api/outbound';

interface EditableItemRow {
  skuId: string;
  expectedQuantity: number;
  unitPrice: number;
}

const statusOptions = [
  { value: 'PENDING', label: '待分配', tagType: 'info' as const },
  { value: 'ALLOCATED', label: '已分配', tagType: 'warning' as const },
  { value: 'PICKED', label: '已拣货', tagType: 'primary' as const },
  { value: 'SHORT_PICKED', label: '短拣', tagType: 'danger' as const },
  { value: 'PARTIAL_SHIPPED', label: '部分发货', tagType: 'warning' as const },
  { value: 'SHIPPED', label: '已发货', tagType: 'success' as const },
  { value: 'CANCELLED', label: '已取消', tagType: 'info' as const },
];

const orderTypeMap: Record<string, string> = {
  SALES: '销售出库',
  TRANSFER: '调拨出库',
  REQUISITION: '领用出库',
  RETURN: '退货出库',
  OTHER: '其他出库',
  OUTBOUND: '普通出库',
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

function formatOrderType(type?: string): string {
  if (!type) return '销售出库';
  return orderTypeMap[type.toUpperCase()] || type;
}

function formatMoney(val?: number | string | null): string {
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? num.toFixed(2) : '0.00';
}

function formatTime(val?: string | null): string {
  if (!val) return '-';
  return String(val).replace('T', ' ').slice(0, 19);
}

// 下拉选项
const warehouseOptions = ref<WarehouseOption[]>([]);
const ownerOptions = ref<CargoOwnerOption[]>([]);
const categoryOptions = ref<CategoryOption[]>([]);
const productOptions = ref<ProductOption[]>([]);

// 列表与筛选状态
const loading = ref(false);
const orders = ref<OutboundOrderVo[]>([]);
const pageNo = ref(1);
const pageSize = ref(10);
const total = ref(0);
const dateRange = ref<[string, string] | null>(null);
const actionBusyId = ref<string | null>(null);
const printLoadingId = ref<string | null>(null);

const query = reactive({
  keyword: '',
  warehouseId: '',
  ownerId: '',
  categoryId: '',
  productName: '',
  status: '',
});

// 新建/编辑表单状态
const formVisible = ref(false);
const formLoading = ref(false);
const formSaving = ref(false);
const editingId = ref<string | null>(null);
const formRef = ref<FormInstance>();

const form = reactive({
  warehouseId: '',
  ownerId: '',
  orderType: 'SALES',
  orderSource: 'MANUAL',
  orderSourceNo: '',
  consignee: '',
  contact: '',
  shippingAddress: '',
  expectedShipTime: '',
  remark: '',
  items: [] as EditableItemRow[],
});

const formRules: FormRules = {
  warehouseId: [{ required: true, message: '请选择出库仓库', trigger: 'change' }],
  ownerId: [{ required: true, message: '请选择所属货主', trigger: 'change' }],
};

// 根据所选货主过滤商品；若该货主下无绑定商品则展示全部商品兜底
const availableProductOptions = computed(() => {
  if (!form.ownerId) {
    return productOptions.value;
  }
  const filtered = productOptions.value.filter(
    (p) => !p.ownerId || p.ownerId === form.ownerId,
  );
  return filtered.length > 0 ? filtered : productOptions.value;
});

const productMap = computed(() => {
  const map = new Map<string, ProductOption>();
  for (const p of productOptions.value) {
    map.set(p.id, p);
  }
  return map;
});

const formTotalQuantity = computed(() =>
  form.items.reduce((sum, item) => sum + (Number(item.expectedQuantity) || 0), 0),
);

const formTotalAmount = computed(() =>
  form.items.reduce(
    (sum, item) => sum + (Number(item.expectedQuantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  ),
);

// 详情抽屉状态
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailData = ref<OutboundOrderDetailVo | null>(null);

// 打印弹窗状态
const printVisible = ref(false);
const printData = reactive<{
  orderNo: string;
  orderType: string;
  warehouseName: string;
  ownerName: string;
  orderTime: string;
  status: string;
  remark: string;
  extraFields: PrintExtraField[];
  items: PrintOrderItem[];
}>({
  orderNo: '',
  orderType: '出库单',
  warehouseName: '',
  ownerName: '',
  orderTime: '',
  status: '',
  remark: '',
  extraFields: [],
  items: [],
});

async function loadOptions() {
  const [warehouses, owners, categories, products] = await Promise.all([
    listWarehouseOptions().catch(() => []),
    listCargoOwnerOptions().catch(() => []),
    listCategoryOptions().catch(() => []),
    listProductOptions().catch(() => []),
  ]);
  warehouseOptions.value = warehouses || [];
  ownerOptions.value = owners || [];
  categoryOptions.value = categories || [];
  productOptions.value = products || [];
}

async function loadOrders() {
  loading.value = true;
  try {
    const res = await listOutboundOrders({
      pageNo: pageNo.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      warehouseId: query.warehouseId || undefined,
      ownerId: query.ownerId || undefined,
      categoryId: query.categoryId || undefined,
      productName: query.productName.trim() || undefined,
      status: query.status || undefined,
      startTime: dateRange.value?.[0] ? `${dateRange.value[0]} 00:00:00` : undefined,
      endTime: dateRange.value?.[1] ? `${dateRange.value[1]} 23:59:59` : undefined,
    });
    orders.value = res?.records || [];
    total.value = res?.total || 0;
  } catch {
    // request.ts 已统一提示错误
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  pageNo.value = 1;
  void loadOrders();
}

function handleReset() {
  query.keyword = '';
  query.warehouseId = '';
  query.ownerId = '';
  query.categoryId = '';
  query.productName = '';
  query.status = '';
  dateRange.value = null;
  pageNo.value = 1;
  void loadOrders();
}

function resetFormState() {
  form.warehouseId = warehouseOptions.value[0]?.id || '';
  form.ownerId = ownerOptions.value[0]?.id || '';
  form.orderType = 'SALES';
  form.orderSource = 'MANUAL';
  form.orderSourceNo = '';
  form.consignee = '';
  form.contact = '';
  form.shippingAddress = '';
  form.expectedShipTime = '';
  form.remark = '';
  form.items = [{ skuId: '', expectedQuantity: 1, unitPrice: 0 }];
}

function openCreateDialog() {
  editingId.value = null;
  resetFormState();
  formVisible.value = true;
}

async function openEditDialog(row: OutboundOrderVo) {
  editingId.value = row.id;
  formVisible.value = true;
  formLoading.value = true;
  try {
    const detail = await getOutboundOrderDetail(row.id);
    form.warehouseId = detail.warehouseId || '';
    form.ownerId = detail.ownerId || '';
    form.orderType = detail.orderType || 'SALES';
    form.orderSource = detail.orderSource || 'MANUAL';
    form.orderSourceNo = detail.orderSourceNo || '';
    form.consignee = detail.consignee || '';
    form.contact = detail.contact || '';
    form.shippingAddress = detail.shippingAddress || '';
    form.expectedShipTime = detail.expectedShipTime ? formatTime(detail.expectedShipTime) : '';
    form.remark = detail.remark || '';
    form.items = (detail.items || []).map((item) => ({
      skuId: item.skuId,
      expectedQuantity: Number(item.expectedQuantity) || 1,
      unitPrice: Number(item.unitPrice) || 0,
    }));
    if (!form.items.length) {
      form.items.push({ skuId: '', expectedQuantity: 1, unitPrice: 0 });
    }
  } catch {
    formVisible.value = false;
  } finally {
    formLoading.value = false;
  }
}

function handleFormOwnerChange() {
  // 货主切换时保留已选但仍存在的商品，其余清空
  const validIds = new Set(availableProductOptions.value.map((p) => p.id));
  for (const row of form.items) {
    if (row.skuId && !validIds.has(row.skuId)) {
      row.skuId = '';
      row.unitPrice = 0;
    }
  }
}

function addItemRow() {
  form.items.push({ skuId: '', expectedQuantity: 1, unitPrice: 0 });
}

function removeItemRow(index: number) {
  if (form.items.length <= 1) return;
  form.items.splice(index, 1);
}

function handleSelectProduct(row: EditableItemRow) {
  const prod = productMap.value.get(row.skuId);
  if (prod && prod.unitPrice !== undefined && prod.unitPrice !== null) {
    row.unitPrice = Number(prod.unitPrice) || 0;
  }
}

function getProductUnit(skuId: string): string {
  return productMap.value.get(skuId)?.unit || '-';
}

async function submitForm() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  if (!form.items.length) {
    ElMessage.warning('请至少添加一条商品明细');
    return;
  }
  const seenSkus = new Set<string>();
  for (let i = 0; i < form.items.length; i += 1) {
    const item = form.items[i];
    if (!item.skuId) {
      ElMessage.warning(`第 ${i + 1} 行请选择物资`);
      return;
    }
    if (!item.expectedQuantity || item.expectedQuantity <= 0) {
      ElMessage.warning(`第 ${i + 1} 行出库数量必须大于 0`);
      return;
    }
    if (seenSkus.has(item.skuId)) {
      ElMessage.warning('明细中存在重复物资，请合并数量后再提交');
      return;
    }
    seenSkus.add(item.skuId);
  }

  const payload: OutboundOrderSavePayload = {
    warehouseId: form.warehouseId,
    ownerId: form.ownerId,
    orderType: form.orderType || undefined,
    orderSource: form.orderSource || undefined,
    orderSourceNo: form.orderSourceNo.trim() || undefined,
    consignee: form.consignee.trim() || undefined,
    contact: form.contact.trim() || undefined,
    shippingAddress: form.shippingAddress.trim() || undefined,
    expectedShipTime: form.expectedShipTime || undefined,
    remark: form.remark.trim() || undefined,
    items: form.items.map((item) => ({
      skuId: item.skuId,
      expectedQuantity: Number(item.expectedQuantity),
      unitPrice: Number(item.unitPrice) || 0,
    })),
  };

  formSaving.value = true;
  try {
    if (editingId.value) {
      await updateOutboundOrder(editingId.value, payload);
      ElMessage.success('出库单已更新');
    } else {
      await createOutboundOrder(payload);
      ElMessage.success('出库单已创建');
      pageNo.value = 1;
    }
    formVisible.value = false;
    await loadOrders();
  } catch {
    // 后端库存不足或校验失败由 request.ts 弹出具体提示
  } finally {
    formSaving.value = false;
  }
}

async function openDetail(id: string) {
  detailVisible.value = true;
  detailLoading.value = true;
  detailData.value = null;
  try {
    detailData.value = await getOutboundOrderDetail(id);
  } catch {
    detailVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
}

async function handleAllocate(row: OutboundOrderVo) {
  const confirmed = await ElMessageBox.confirm(
    `确认为出库单 ${row.orderNo} 执行 FEFO（效期优先）库存分配？分配后将锁定对应可用库存。`,
    'FEFO 分配库存',
    { type: 'info', confirmButtonText: '确认分配', cancelButtonText: '取消' },
  ).then(
    () => true,
    () => false,
  );
  if (!confirmed) return;

  actionBusyId.value = row.id;
  try {
    const updated = await allocateOutboundOrder(row.id);
    ElMessage.success('FEFO 库存分配成功，已锁定可用库存');
    if (detailVisible.value && detailData.value?.id === row.id) {
      detailData.value = updated;
    }
    await loadOrders();
  } catch {
    // request.ts 已提示
  } finally {
    actionBusyId.value = null;
  }
}

async function handleCancel(row: OutboundOrderVo) {
  const tip =
    row.status === 'ALLOCATED'
      ? `确认取消出库单 ${row.orderNo}？系统将自动释放已占用的库存并恢复可用数量。`
      : `确认取消待分配出库单 ${row.orderNo}？`;
  const confirmed = await ElMessageBox.confirm(tip, '取消出库单', {
    type: 'warning',
    confirmButtonText: '确认取消',
    cancelButtonText: '返回',
  }).then(
    () => true,
    () => false,
  );
  if (!confirmed) return;

  actionBusyId.value = row.id;
  try {
    await cancelOutboundOrder(row.id);
    ElMessage.success(row.status === 'ALLOCATED' ? '出库单已取消，占用库存已释放' : '出库单已取消');
    if (detailVisible.value && detailData.value?.id === row.id) {
      await openDetail(row.id);
    }
    await loadOrders();
  } catch {
    // request.ts 已提示
  } finally {
    actionBusyId.value = null;
  }
}

async function handleDelete(row: OutboundOrderVo) {
  const confirmed = await ElMessageBox.confirm(
    `确认删除出库单 ${row.orderNo}？删除后无法恢复。`,
    '删除出库单',
    { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' },
  ).then(
    () => true,
    () => false,
  );
  if (!confirmed) return;

  actionBusyId.value = row.id;
  try {
    await deleteOutboundOrder(row.id);
    ElMessage.success('出库单已删除');
    if (detailVisible.value && detailData.value?.id === row.id) {
      detailVisible.value = false;
    }
    await loadOrders();
  } catch {
    // request.ts 已提示
  } finally {
    actionBusyId.value = null;
  }
}

function openPrintFromDetail(detail: OutboundOrderDetailVo) {
  printData.orderNo = detail.orderNo || '';
  printData.orderType = formatOrderType(detail.orderType);
  printData.warehouseName = detail.warehouseName || '';
  printData.ownerName = detail.ownerName || '';
  printData.orderTime = formatTime(detail.createTime);
  printData.status = getStatusMeta(detail.status).label;
  printData.remark = detail.remark || '';
  printData.extraFields = [
    { label: '收货人', value: detail.consignee || '-' },
    { label: '联系方式', value: detail.contact || '-' },
    { label: '波次号', value: detail.waveNo || '-' },
    { label: '来源单号', value: detail.orderSourceNo || '-' },
    { label: '收货地址', value: detail.shippingAddress || '-' },
  ];
  printData.items = (detail.items || []).map((item) => ({
    productCode: item.productCode,
    productName: item.productName || item.skuId,
    productSpec: item.productSpec,
    unit: item.unit,
    batchNumber: item.batchNumber,
    quantity: Number(item.expectedQuantity) || 0,
    unitPrice: Number(item.unitPrice) || 0,
    amount:
      item.amount !== undefined && item.amount !== null
        ? Number(item.amount)
        : (Number(item.expectedQuantity) || 0) * (Number(item.unitPrice) || 0),
  }));
  printVisible.value = true;
}

async function handlePrint(id: string) {
  printLoadingId.value = id;
  try {
    const detail = await getOutboundOrderDetail(id);
    openPrintFromDetail(detail);
  } catch {
    // request.ts 已提示
  } finally {
    printLoadingId.value = null;
  }
}

onMounted(async () => {
  await Promise.all([loadOptions(), loadOrders()]);
});
</script>

<style scoped>
.items-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 10px;
  gap: 12px;
}

.items-section-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.items-section-tip {
  font-size: 12px;
  color: #8490a0;
}

.form-items-table {
  margin-bottom: 12px;
}

.product-option-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.product-option-price {
  color: #8490a0;
  font-size: 12px;
}

.form-totals-bar {
  display: flex;
  justify-content: flex-end;
  gap: 24px;
  padding: 10px 14px;
  background: #f8fafd;
  border: 1px solid #e7edf5;
  border-radius: 6px;
  font-size: 13px;
  color: #4b5563;
}

.form-totals-bar b {
  color: #182334;
  font-size: 15px;
}

.detail-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.detail-order-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-order-no {
  font-size: 18px;
  font-weight: 700;
  color: #182334;
}

.detail-top-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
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

.detail-table {
  margin-bottom: 8px;
}

.empty-inline-tip {
  color: #98a3b3;
  font-size: 12px;
}

.pkg-items-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
