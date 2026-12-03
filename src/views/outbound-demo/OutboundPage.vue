<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">星</span><b>星辰 IOT</b></div>
      <div class="nav-caption">仓储中心</div>
      <RouterLink class="nav-item" :class="{ active: route.path === '/outbound' }" to="/outbound">▣ <span>出库单管理</span></RouterLink>
      <RouterLink class="nav-item" :class="{ active: route.path === '/inventory' }" to="/inventory">▤ <span>库存管理</span></RouterLink>
      <RouterLink class="nav-item" :class="{ active: route.path === '/shipments' }" to="/shipments">◫ <span>发货管理</span></RouterLink>
      <RouterLink class="nav-item" :class="{ active: route.path === '/waves' }" to="/waves">⌁ <span>波次管理</span></RouterLink>
      <div class="nav-caption">基础资料</div>
      <RouterLink class="nav-item" :class="{ active: route.path === '/products' }" to="/products">◇ <span>商品管理</span></RouterLink>
      <RouterLink class="nav-item" :class="{ active: route.path === '/owners' }" to="/owners">◎ <span>货主管理</span></RouterLink>
      <div class="nav-caption">审计</div>
      <RouterLink class="nav-item" :class="{ active: route.path === '/trans' }" to="/trans">↕ <span>库存流水</span></RouterLink>
      <div class="sidebar-foot">{{ useOutboundMock ? '演示环境 · Mock 数据' : '仓储管理系统' }}</div>
    </aside>
    <main class="main-area">
      <header class="topbar"><span>仓储中心 / <b>出库单管理</b></span><span class="user-chip">林</span></header>
      <section class="content">
        <div class="page-heading"><div><h1>出库单管理</h1><p>统一查看订单、商品明细与库存分配进度</p></div><el-button type="primary" @click="openCreate">＋ 新建出库单</el-button></div>
        <div class="metrics">
          <div class="metric"><span>待审核出库单</span><strong>18</strong><small>较昨日 +4.2%</small></div>
          <div class="metric"><span>今日待拣货</span><strong>42</strong><small>已分配库位 86%</small></div>
          <div class="metric"><span>可用库存 SKU</span><strong>1,286</strong><small>库存健康度 93%</small></div>
          <div class="metric"><span>今日发货包裹</span><strong>126</strong><small>准时率 98.6%</small></div>
        </div>
        <div class="workspace">
          <section class="table-panel">
            <div class="panel-heading"><div><b>出库单列表</b><small>共 {{ total }} 条记录</small></div><el-button text @click="loadOrders()">刷新</el-button></div>
            <el-form class="filters" inline @submit.prevent="search">
              <el-input v-model="keyword" clearable placeholder="出库单号 / 货主" />
              <el-select v-model="statusFilter" clearable placeholder="全部状态"><el-option v-for="item in statuses" :key="item" :label="item" :value="item" /></el-select>
              <el-select v-model="ownerFilter" clearable placeholder="全部货主"><el-option v-for="item in owners" :key="item" :label="item" :value="item" /></el-select>
              <el-button type="primary" native-type="submit">查询</el-button><el-button @click="resetFilters">重置</el-button>
            </el-form>
            <el-table v-loading="listLoading" :data="orders" highlight-current-row @row-click="showDetail" row-key="id">
              <el-table-column prop="no" label="出库单号" min-width="175"><template #default="{ row }"><el-button link type="primary" @click.stop="showDetail(row)">{{ row.no }}</el-button></template></el-table-column>
              <el-table-column prop="owner" label="货主" min-width="100" />
              <el-table-column prop="warehouse" label="仓库" min-width="100" />
              <el-table-column prop="items" label="商品数" width="82" />
              <el-table-column label="订单金额" width="112"><template #default="{ row }">{{ currency.format(row.amount) }}</template></el-table-column>
              <el-table-column label="状态" width="100"><template #default="{ row }"><el-tag :type="statusType(row.status)" effect="light">{{ row.status }}</el-tag></template></el-table-column>
              <el-table-column prop="time" label="创建时间" width="108" />
              <el-table-column label="操作" width="150" fixed="right"><template #default="{ row }"><el-button link type="primary" @click.stop="showDetail(row)">查看</el-button><el-button link type="primary" :disabled="row.status !== '草稿' || busy" @click.stop="editOrder(row)">编辑</el-button><el-button link type="danger" :disabled="row.status !== '草稿' || busy" @click.stop="removeOrder(row)">删除</el-button></template></el-table-column>
              <template #empty><el-empty description="没有匹配的出库单" :image-size="72" /></template>
            </el-table>
            <div class="pagination"><el-pagination v-model:current-page="page" v-model:page-size="pageSize" @change="loadOrders()" :total="total" :page-sizes="[5, 10, 20]" layout="total, sizes, prev, pager, next" /></div>
          </section>
          <OutboundDetail :order="selected" :loading="detailLoading" :busy="busy"
            @close="closeDetail" @edit="editOrder" @submit="submitOrder" />
        </div>
      </section>
    </main>
    <OutboundForm v-model:visible="dialogVisible" :order="editingOrder" :saving="saving"
      :owners="owners" :warehouses="warehouses" @save="saveOrder" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  outboundApi, outboundStatuses as statuses, useOutboundMock,
  type OutboundDetail as Detail, type OutboundInput, type OutboundOrder, type OutboundQuery, type OutboundStatus,
} from '../../api/outbound';
import OutboundDetail from './OutboundDetail.vue';
import OutboundForm from './OutboundForm.vue';

const owners = ['星河数码', '蓝鲸生活', '云杉家居', '北斗户外'];
const route = useRoute();
const warehouses = ['华东一仓', '华南二仓', '华北一仓'];
const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
const keyword = ref('');
const statusFilter = ref<OutboundStatus | ''>('');
const ownerFilter = ref('');
const page = ref(1);
const pageSize = ref(5);
const total = ref(0);
const orders = ref<OutboundOrder[]>([]);
const selected = ref<Detail | null>(null);
const editingOrder = ref<OutboundOrder | null>(null);
const dialogVisible = ref(false);
const listLoading = ref(false);
const detailLoading = ref(false);
const saving = ref(false);
const busy = ref(false);
let listRequest = 0;
let detailRequest = 0;
let filters: Pick<OutboundQuery, 'keyword' | 'owner' | 'status'> = {};

const statusTypes = {
  草稿: 'info', 待审核: 'warning', 拣货中: 'primary', 已发货: 'success', 已完成: 'success',
} as const;
const statusType = (status: OutboundStatus) => statusTypes[status];

async function loadOrders() {
  const request = ++listRequest;
  listLoading.value = true;
  try {
    const result = await outboundApi.list({ ...filters, pageNo: page.value, pageSize: pageSize.value });
    if (request !== listRequest) return;
    const lastPage = Math.max(1, Math.ceil(result.total / pageSize.value));
    if (page.value > lastPage) {
      page.value = lastPage;
      return await loadOrders();
    }
    orders.value = result.records;
    total.value = result.total;
  } catch {
    if (request === listRequest) ElMessage.error('查询出库单失败');
  } finally {
    if (request === listRequest) listLoading.value = false;
  }
}

function search() {
  filters = {
    keyword: keyword.value.trim() || undefined,
    status: statusFilter.value || undefined,
    owner: ownerFilter.value || undefined,
  };
  page.value = 1;
  void loadOrders();
}

function resetFilters() {
  keyword.value = '';
  statusFilter.value = '';
  ownerFilter.value = '';
  search();
}

async function showDetail(order: OutboundOrder) {
  const request = ++detailRequest;
  detailLoading.value = true;
  if (selected.value?.id !== order.id) selected.value = null;
  try {
    const detail = await outboundApi.detail(order.id);
    if (request === detailRequest) selected.value = detail;
  } catch {
    if (request === detailRequest) ElMessage.error('获取出库单详情失败');
  } finally {
    if (request === detailRequest) detailLoading.value = false;
  }
}

function closeDetail() {
  ++detailRequest;
  selected.value = null;
  detailLoading.value = false;
}

function openCreate() {
  editingOrder.value = null;
  dialogVisible.value = true;
}

function editOrder(order: OutboundOrder) {
  editingOrder.value = order;
  dialogVisible.value = true;
}

async function saveOrder(data: OutboundInput) {
  if (saving.value) return;
  saving.value = true;
  try {
    const editing = editingOrder.value;
    const order = editing ? await outboundApi.update(editing.id, data) : await outboundApi.create(data);
    dialogVisible.value = false;
    ElMessage.success(editing ? '出库单已更新' : '出库单已创建');
    if (!editing) resetFilters();
    else await loadOrders();
    await showDetail(order);
  } catch {
    ElMessage.error('保存出库单失败');
  } finally {
    saving.value = false;
  }
}

async function changeDraft(order: OutboundOrder, action: 'remove' | 'submit') {
  if (busy.value) return;
  const removing = action === 'remove';
  const label = removing ? '删除出库单' : '提交审核';
  busy.value = true;
  try {
    const confirmed = await ElMessageBox.confirm(
      `确认${removing ? '删除' : '提交'}出库单 ${order.no}？`,
      label,
      { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' },
    ).then(() => true, () => false);
    if (!confirmed) return;
    await outboundApi[action](order.id);
    if (selected.value?.id === order.id) {
      if (removing) closeDetail();
      else await showDetail(order);
    }
    await loadOrders();
    ElMessage.success(removing ? '出库单已删除' : '已提交审核');
  } catch {
    ElMessage.error(`${label}失败`);
  } finally {
    busy.value = false;
  }
}

const removeOrder = (order: OutboundOrder) => changeDraft(order, 'remove');
const submitOrder = (order: OutboundOrder) => changeDraft(order, 'submit');

onMounted(async () => {
  await loadOrders();
  if (orders.value[0] && detailRequest === 0) await showDetail(orders.value[0]);
});
</script>

<style scoped>
.app-shell{min-height:100vh;display:flex;background:#f4f7fb;color:#182334;font:14px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif}.sidebar{width:220px;flex:none;background:#101a2d;color:#c4cede;padding:22px 14px;display:flex;flex-direction:column}.brand{height:42px;display:flex;align-items:center;gap:10px;color:#fff;font-size:17px;padding:0 10px 22px}.brand-mark{width:30px;height:30px;border-radius:8px;background:#2864ff;display:grid;place-items:center;font-weight:700}.nav-caption{padding:15px 11px 7px;color:#77859b;font-size:11px}.nav-item{border:0;background:transparent;color:#aebbd0;text-align:left;padding:11px;border-radius:6px;margin:2px 0;display:flex;gap:12px;align-items:center;font:inherit}.nav-item.active{background:#2864ff;color:white}.sidebar-foot{margin-top:auto;border-top:1px solid #22304a;padding:15px 10px 0;color:#8290a6;font-size:12px}.main-area{flex:1;min-width:0}.topbar{height:66px;background:#fff;border-bottom:1px solid #e7edf5;padding:0 28px;display:flex;align-items:center;justify-content:space-between;color:#7b8798}.topbar b{color:#182334}.user-chip{height:32px;width:32px;border-radius:50%;display:grid;place-items:center;background:#dce7ff;color:#2856ce;font-weight:700}.content{padding:25px 28px;max-width:1600px;margin:auto}.page-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}.page-heading h1{font-size:24px;margin:0 0 4px;font-weight:650}.page-heading p{margin:0;color:#7b8798}.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}.metric{background:#fff;border:1px solid #e7edf5;border-radius:6px;padding:15px 18px;display:grid;gap:3px}.metric span{font-size:13px;color:#7b8798}.metric strong{font-size:25px}.metric small{font-size:12px;color:#11a36a}.workspace{display:grid;grid-template-columns:minmax(0,1fr) minmax(310px, 365px);gap:16px;align-items:start}.table-panel,:deep(.detail-panel){background:#fff;border:1px solid #e7edf5;border-radius:6px;min-width:0}.panel-heading{height:62px;padding:0 18px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e7edf5}.panel-heading b{font-size:15px}.panel-heading small{display:block;color:#8a96a6;font-size:12px;margin-top:2px}.filters{padding:13px 18px 2px;border-bottom:1px solid #eef2f7}.filters :deep(.el-input){width:200px}.filters :deep(.el-select){width:140px}.table-panel :deep(.el-table th.el-table__cell){background:#fbfcfe;color:#8290a4;font-weight:600}.table-panel :deep(.el-table .cell){white-space:nowrap}.order-link{color:#2456cf;font-weight:650;cursor:pointer}.pagination{display:flex;justify-content:flex-end;padding:14px 16px;overflow-x:auto}.filters{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-bottom:13px}.nav-item[aria-disabled="true"]{opacity:.65}:deep(.detail-panel){position:sticky;top:16px}:deep(.detail-heading){padding:17px 17px 14px;border-bottom:1px solid #e7edf5;display:flex;justify-content:space-between;gap:8px}:deep(.detail-heading) b{font-size:15px}:deep(.detail-heading) small{display:block;color:#8490a0;font-size:12px;margin-top:3px}:deep(.detail-content){padding:17px}:deep(.detail-grid){display:grid;grid-template-columns:1fr 1fr;gap:15px}:deep(.detail-grid) label{display:block;font-size:11px;color:#98a3b3;margin-bottom:5px}:deep(.detail-grid) b{font-size:13px}:deep(.timeline){display:flex;justify-content:space-between;margin:24px 0 26px;color:#c5cbd4;font-size:16px}:deep(.timeline) span{position:relative;text-align:center}:deep(.timeline) small{display:block;font-size:11px;margin-top:5px}:deep(.timeline) .done{color:#2864ff}:deep(.timeline) .current{color:#f08a35}:deep(.detail-content) h3{font-size:13px;margin:20px 0 10px}:deep(.detail-content) h3 small{float:right;color:#8490a0;font-size:11px;font-weight:400}:deep(.sku-row){display:flex;justify-content:space-between;padding:11px;border:1px solid #e7edf5;border-bottom:0;gap:10px}:deep(.sku-row:not(:has(+ .sku-row))){border-bottom:1px solid #e7edf5}:deep(.empty-section){color:#8490a0;font-size:12px}:deep(.sku-row) b{font-size:12px}:deep(.sku-row) small{display:block;color:#8b96a5;font-size:11px}:deep(.sku-row)>div:last-child{text-align:right}:deep(.allocation){padding:10px 0;border-bottom:1px solid #eef2f7;color:#536278;font-size:12px}:deep(.allocation) span{float:right;color:#2864ff}:deep(.detail-actions){display:flex;justify-content:flex-end;margin-top:18px}:deep(.empty-detail){min-height:380px;display:grid;place-items:center}@media(max-width:1200px){.workspace{grid-template-columns:minmax(0,1fr)}:deep(.detail-panel){position:static}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:720px){.sidebar{width:62px;padding:18px 7px}.brand{padding-left:8px}.brand b,.nav-caption,.nav-item span,.sidebar-foot{display:none}.nav-item{justify-content:center}.topbar{padding:0 14px}.content{padding:18px 12px}.page-heading{align-items:flex-start}.page-heading h1{font-size:21px}.metrics{gap:8px}.metric{padding:12px}.metric strong{font-size:21px}.workspace{display:block}:deep(.detail-panel){margin-top:12px}.filters{display:flex;flex-wrap:wrap}.filters :deep(.el-input),.filters :deep(.el-select){width:100%}}
 :deep(.timeline){display:flex;align-items:flex-start;margin:24px 0 26px;color:#c5cbd4;font-size:16px}:deep(.timeline-step){position:relative;z-index:1;flex:0 0 54px;text-align:center;color:#c5cbd4}:deep(.timeline-dot){width:26px;height:26px;border-radius:50%;display:grid;place-items:center;margin:0 auto;background:#c5cbd4;color:#fff;font-size:13px;font-style:normal;font-weight:700}:deep(.timeline-step) small{display:block;white-space:nowrap;font-size:11px;margin-top:8px}:deep(.timeline-step.done){color:#2864ff}:deep(.timeline-step.current){color:#f08a35}:deep(.timeline-step.done .timeline-dot){background:#2864ff}:deep(.timeline-step.current .timeline-dot){background:#f08a35}:deep(.timeline-connector){height:3px;flex:1;margin:12px 4px 0;background:#e1e6ee;border-radius:2px}:deep(.timeline-connector.filled){background:#2864ff}
</style>
