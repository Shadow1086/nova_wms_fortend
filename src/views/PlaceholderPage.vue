<template>
  <section class="content placeholder-content">
    <div class="page-heading">
      <div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="applyFilter">
          <el-input
            v-model="keyword"
            clearable
            placeholder="搜索名称、编码、单号、SKU、库位"
            style="width: 280px"
          />
          <el-select
            v-if="isInventory || isShipment || isWave"
            v-model="status"
            clearable
            placeholder="全部状态"
            style="width: 140px"
          >
            <el-option v-for="item in statusOptions" :key="item" :label="item" :value="item" />
          </el-select>
          <el-button type="primary" native-type="submit">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form>
        <el-button v-if="canCreate" type="primary" @click="openCreate">＋ 新建</el-button>
      </div>

      <div class="summary-row">
        <div v-for="item in summary" :key="item.label">
          <span>{{ item.label }}</span>
          <b>{{ item.value }}</b>
        </div>
      </div>

      <el-table :data="filteredRows" stripe highlight-current-row @row-click="showRow">
        <el-table-column
          v-for="column in columns"
          :key="column.prop"
          :prop="column.prop"
          :label="column.label"
          :min-width="column.width || 120"
        >
          <template #default="{ row }">
            <el-tag v-if="column.prop === 'status'" :type="tagType(row.status)" effect="light">
              {{ row.status }}
            </el-tag>
            <span v-else>{{ row[column.prop] }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns.length" label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click.stop="showRow(row)">查看</el-button>
            <el-button v-if="isWave" link type="primary" @click.stop="progress(row)">
              {{ row.status === '已完成' ? '查看任务' : '推进作业' }}
            </el-button>
            <el-button v-if="isShipment" link type="primary" @click.stop="handoff(row)">
              {{ row.status === '已交接' ? '查看包裹' : '交接发货' }}
            </el-button>
            <el-button
              v-if="canCreate && !isInventory && !isShipment && !isWave"
              link
              type="primary"
              @click.stop="editRow(row)"
            >
              编辑
            </el-button>
            <el-button
              v-if="isOwner || isProduct"
              link
              :type="row.status === '启用' ? 'danger' : 'success'"
              @click.stop="toggle(row)"
            >
              {{ row.status === '启用' ? '停用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
        <template #empty><el-empty description="模块接入中，暂无数据" /></template>
      </el-table>

      <el-pagination
        class="pagination"
        layout="total, prev, pager, next"
        :total="filteredRows.length"
        :page-size="10"
      />
    </section>

    <el-drawer v-model="drawerVisible" :title="detailTitle" size="430px">
      <div v-if="selected" class="drawer-body">
        <div class="detail-grid">
          <div v-for="column in columns" :key="column.prop">
            <label>{{ column.label }}</label>
            <b>{{ selected[column.prop] }}</b>
          </div>
        </div>
        <el-divider />
        <h3>操作记录</h3>
        <el-timeline>
          <el-timeline-item v-for="item in history" :key="item.time" :timestamp="item.time">
            {{ item.text }}
          </el-timeline-item>
        </el-timeline>
        <el-button v-if="isInventory" type="primary" @click="ElMessage.info('已打开库存分配模拟器')">
          模拟分配库存
        </el-button>
      </div>
    </el-drawer>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑' + title : '新建' + title" width="520px">
      <el-form ref="formRef" :model="form" label-width="100px">
        <el-form-item
          v-for="field in formFields"
          :key="field.prop"
          :label="field.label"
          :prop="field.prop"
          :rules="field.required ? [{ required: true, message: '请输入' + field.label, trigger: 'blur' }] : undefined"
        >
          <el-input v-model="form[field.prop]" :placeholder="'请输入' + field.label" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';

const route = useRoute();
const title = computed(() => String(route.meta.title ?? '仓储中心'));
const description = computed(() => String(route.meta.description ?? ''));
const keyword = ref('');
const status = ref('');
const dialogVisible = ref(false);
const drawerVisible = ref(false);
const editing = ref(false);
const selected = ref<Record<string, string> | null>(null);
const formRef = ref();
const form = reactive<Record<string, string>>({
  code: '',
  name: '',
  contact: '',
  expiry: '',
  barcode: '',
  sku: '',
  location: '',
  carrier: '',
  tracking: '',
});

const isOwner = computed(() => route.path === '/owners');
const isProduct = computed(() => route.path === '/products');
const isInventory = computed(() => route.path === '/inventory');
const isShipment = computed(() => route.path === '/shipments');
const isWave = computed(() => route.path === '/waves');
const canCreate = computed(() => isOwner.value || isProduct.value || isWave.value || isShipment.value);
const statusOptions = computed(() =>
  isOwner.value || isProduct.value
    ? ['启用', '停用']
    : isShipment.value
      ? ['待交接', '部分发货', '已交接']
      : isWave.value
        ? ['待组波', '拣货中', '已完成']
        : ['可用', '缺货', '已分配'],
);

const datasets = reactive<Record<string, Record<string, string>[]>>({
  '/owners': [
    { code: 'OWN-001', name: '晨光食品', contact: '周敏 138****1201', expiry: '2027-06-30', status: '启用', count: '12 个SKU' },
  ],
  '/products': [
    { sku: 'MILK-250', name: '纯牛奶 250mL', barcode: '6901234567012', owner: '晨光食品', unit: '盒', rule: 'FEFO', status: '启用' },
  ],
  '/inventory': [
    { sku: 'MILK-250', name: '纯牛奶 250mL', batch: 'M01', location: 'A-01-01', warehouse: '华东一仓', owner: '晨光食品', onhand: '5', allocated: '0', available: '5', status: '可用' },
  ],
  '/waves': [
    { code: 'WAVE-001', name: '华东仓晨间波次', orders: '2', sku: '2', quantity: '12', progress: '8 / 12', status: '拣货中' },
  ],
  '/shipments': [
    { package: 'PKG-001', order: 'OUT-001', items: '牛奶 M01 ×4；酸奶 Y01 ×2', carrier: '顺丰速运', tracking: 'SF123456789', time: '2026-11-27 14:00', status: '已交接' },
  ],
  '/trans': [
    { time: '2026-11-27 14:00', reference: 'OUT-001 / PKG-001', sku: 'MILK-250', batch: 'M01', location: 'A-01-01', change: '-4', reason: '发货交接', operator: '林仓' },
  ],
});

const rows = computed(() => datasets[route.path] || []);
const filteredRows = computed(() =>
  rows.value
    .filter((row) => !keyword.value || Object.values(row).some((value) => value.toLowerCase().includes(keyword.value.toLowerCase())))
    .filter((row) => !status.value || row.status === status.value),
);

const fieldSets: Record<string, { prop: string; label: string; required?: boolean }[]> = {
  '/owners': [
    { prop: 'code', label: '货主编码', required: true },
    { prop: 'name', label: '货主名称', required: true },
    { prop: 'contact', label: '联系人' },
    { prop: 'expiry', label: '资质有效期' },
  ],
  '/products': [
    { prop: 'sku', label: 'SKU编码', required: true },
    { prop: 'name', label: '商品名称', required: true },
    { prop: 'barcode', label: '商品条码', required: true },
    { prop: 'owner', label: '货主' },
    { prop: 'unit', label: '计量单位' },
  ],
  '/waves': [
    { prop: 'code', label: '波次编号', required: true },
    { prop: 'name', label: '波次名称', required: true },
  ],
  '/shipments': [
    { prop: 'package', label: '包裹号', required: true },
    { prop: 'order', label: '出库单号', required: true },
    { prop: 'carrier', label: '承运商' },
    { prop: 'tracking', label: '运单号' },
  ],
};

const columnsMap: Record<string, { prop: string; label: string; width?: number }[]> = {
  '/owners': [
    { prop: 'code', label: '货主编码' },
    { prop: 'name', label: '货主名称' },
    { prop: 'contact', label: '联系人' },
    { prop: 'expiry', label: '资质有效期' },
    { prop: 'count', label: '业务规模' },
    { prop: 'status', label: '状态' },
  ],
  '/products': [
    { prop: 'sku', label: 'SKU编码' },
    { prop: 'name', label: '商品名称' },
    { prop: 'barcode', label: '条码' },
    { prop: 'owner', label: '货主' },
    { prop: 'unit', label: '单位' },
    { prop: 'rule', label: '效期规则' },
    { prop: 'status', label: '状态' },
  ],
  '/inventory': [
    { prop: 'sku', label: 'SKU' },
    { prop: 'batch', label: '批次' },
    { prop: 'location', label: '库位' },
    { prop: 'warehouse', label: '仓库' },
    { prop: 'owner', label: '货主' },
    { prop: 'onhand', label: '在库' },
    { prop: 'allocated', label: '已分配' },
    { prop: 'available', label: '可用' },
    { prop: 'status', label: '状态' },
  ],
  '/waves': [
    { prop: 'code', label: '波次编号' },
    { prop: 'name', label: '波次名称' },
    { prop: 'orders', label: '订单数' },
    { prop: 'sku', label: 'SKU数' },
    { prop: 'quantity', label: '应拣数量' },
    { prop: 'progress', label: '拣货进度' },
    { prop: 'status', label: '状态' },
  ],
  '/shipments': [
    { prop: 'package', label: '包裹号' },
    { prop: 'order', label: '出库单' },
    { prop: 'items', label: '包裹明细' },
    { prop: 'carrier', label: '承运商' },
    { prop: 'tracking', label: '运单号' },
    { prop: 'time', label: '交接时间' },
    { prop: 'status', label: '状态' },
  ],
  '/trans': [
    { prop: 'time', label: '发生时间' },
    { prop: 'reference', label: '关联单据' },
    { prop: 'sku', label: 'SKU' },
    { prop: 'batch', label: '批次' },
    { prop: 'location', label: '库位' },
    { prop: 'change', label: '数量变动' },
    { prop: 'reason', label: '变动原因' },
    { prop: 'operator', label: '操作人' },
  ],
};

const columns = computed(() => columnsMap[route.path] || []);
const formFields = computed(() => fieldSets[route.path] || []);
const summary = computed(() => [
  { label: '记录总数', value: rows.value.length },
  { label: '当前筛选', value: filteredRows.value.length },
  { label: '待处理', value: rows.value.filter((x) => ['待交接', '待组波', '缺货'].includes(x.status)).length },
]);
const detailTitle = computed(() => (selected.value ? `${title.value}详情` : title.value));
const history = computed(() => [
  { time: '2026-11-27 15:20', text: '系统记录当前状态' },
  { time: '2026-11-27 14:00', text: '操作员完成业务节点' },
]);

function tagType(value: string) {
  return ['启用', '可用', '已完成', '已交接'].includes(value)
    ? 'success'
    : ['停用', '缺货'].includes(value)
      ? 'danger'
      : 'warning';
}
function applyFilter() {}
function reset() {
  keyword.value = '';
  status.value = '';
}
function showRow(row: Record<string, string>) {
  selected.value = row;
  drawerVisible.value = true;
}
function openCreate() {
  editing.value = false;
  Object.keys(form).forEach((k) => {
    form[k] = '';
  });
  dialogVisible.value = true;
}
function editRow(row: Record<string, string>) {
  editing.value = true;
  Object.assign(form, row);
  dialogVisible.value = true;
}
function save() {
  const item = { ...form, status: '启用' };
  if (!datasets[route.path]) {
    datasets[route.path] = [];
  }
  if (editing.value) {
    const old = rows.value.find((x) => x.code === form.code || x.sku === form.sku);
    if (old) {
      Object.assign(old, item);
    }
  } else {
    datasets[route.path].unshift(item);
  }
  dialogVisible.value = false;
  ElMessage.success('模拟数据已保存');
}
function toggle(row: Record<string, string>) {
  row.status = row.status === '启用' ? '停用' : '启用';
  ElMessage.success(`已${row.status}`);
}
function progress(row: Record<string, string>) {
  row.status = row.status === '待组波' ? '拣货中' : row.status === '拣货中' ? '已完成' : row.status;
  ElMessage.success('波次进度已更新');
}
function handoff(row: Record<string, string>) {
  if (row.status === '已交接') {
    ElMessage.info('该包裹已交接，重复操作不会重复扣减库存');
    return;
  }
  row.status = '已交接';
  row.time = '2026-11-27 16:00';
  ElMessage.success('包裹交接完成，已生成库存流水');
}
</script>
