<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>仓库管理</h1>
        <p>维护多仓库编码、名称、属性及启停状态</p>
      </div>
      <el-button type="primary" @click="openCreate">＋ 新建仓库</el-button>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="仓库编码 / 仓库名称"
            style="width: 220px"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 130px">
            <el-option label="启用" value="ACTIVE" />
            <el-option label="停用" value="INACTIVE" />
            <el-option label="已创建" value="CREATED" />
          </el-select>
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="records" stripe>
        <el-table-column prop="warehouseCode" label="仓库编码" min-width="120" />
        <el-table-column prop="warehouseName" label="仓库名称" min-width="180" />
        <el-table-column prop="warehouseAttr" label="仓库属性" min-width="130">
          <template #default="{ row }">{{ attrLabel(row.warehouseAttr) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" effect="light">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createBy" label="创建人" width="110">
          <template #default="{ row }">{{ row.createBy || '-' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="165" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无仓库数据" :image-size="72" />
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

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑仓库' : '新建仓库'"
      width="500px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="仓库编码" prop="warehouseCode">
          <el-input v-model.trim="form.warehouseCode" placeholder="例如 WH-01" />
        </el-form-item>
        <el-form-item label="仓库名称" prop="warehouseName">
          <el-input v-model.trim="form.warehouseName" placeholder="例如 华东一号仓" />
        </el-form-item>
        <el-form-item label="仓库属性">
          <el-select v-model="form.warehouseAttr" style="width: 100%">
            <el-option label="成品仓 (FINISHED_GOODS)" value="FINISHED_GOODS" />
            <el-option label="原料仓 (RAW_MATERIAL)" value="RAW_MATERIAL" />
            <el-option label="综合仓 (GENERAL)" value="GENERAL" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="ACTIVE" />
            <el-option label="停用" value="INACTIVE" />
            <el-option label="已创建" value="CREATED" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import {
  createWarehouseApi,
  deleteWarehouseApi,
  listWarehousesApi,
  updateWarehouseApi,
  type WarehouseItem,
} from '../api/basic';

const loading = ref(false);
const saving = ref(false);
const records = ref<WarehouseItem[]>([]);
const total = ref(0);

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  keyword: '',
  status: '',
});

const dialogVisible = ref(false);
const editingId = ref('');
const formRef = ref<FormInstance>();
const form = reactive({
  warehouseCode: '',
  warehouseName: '',
  warehouseAttr: 'FINISHED_GOODS',
  status: 'ACTIVE',
});

const rules: FormRules = {
  warehouseCode: [{ required: true, message: '请输入仓库编码', trigger: 'blur' }],
  warehouseName: [{ required: true, message: '请输入仓库名称', trigger: 'blur' }],
};

function attrLabel(attr?: string): string {
  const map: Record<string, string> = {
    FINISHED_GOODS: '成品仓',
    RAW_MATERIAL: '原料仓',
    GENERAL: '综合仓',
  };
  return (attr && map[attr]) || attr || '-';
}

function statusLabel(status?: string): string {
  if (status === 'ACTIVE' || status === '1') return '启用';
  if (status === 'INACTIVE' || status === '0') return '停用';
  if (status === 'CREATED') return '已创建';
  return status || '-';
}

function statusType(status?: string): 'success' | 'danger' | 'info' {
  if (status === 'ACTIVE' || status === '1') return 'success';
  if (status === 'INACTIVE' || status === '0') return 'danger';
  return 'info';
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listWarehousesApi({
      pageNo: query.pageNo,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      status: query.status || undefined,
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
  query.status = '';
  loadList();
}

function openCreate(): void {
  editingId.value = '';
  form.warehouseCode = '';
  form.warehouseName = '';
  form.warehouseAttr = 'FINISHED_GOODS';
  form.status = 'ACTIVE';
  dialogVisible.value = true;
}

function openEdit(row: WarehouseItem): void {
  editingId.value = row.id;
  form.warehouseCode = row.warehouseCode;
  form.warehouseName = row.warehouseName;
  form.warehouseAttr = row.warehouseAttr || 'FINISHED_GOODS';
  form.status = row.status || 'ACTIVE';
  dialogVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  saving.value = true;
  try {
    const payload = {
      warehouseCode: form.warehouseCode,
      warehouseName: form.warehouseName,
      warehouseAttr: form.warehouseAttr,
      status: form.status,
    };
    if (editingId.value) {
      await updateWarehouseApi(editingId.value, payload);
      ElMessage.success('仓库信息已更新');
    } else {
      await createWarehouseApi(payload);
      ElMessage.success('仓库已创建');
    }
    dialogVisible.value = false;
    await loadList();
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: WarehouseItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除仓库「${row.warehouseName}」吗？`, '删除确认', {
      type: 'warning',
    });
    await deleteWarehouseApi(row.id);
    ElMessage.success('仓库已删除');
    await loadList();
  } catch {
    // 取消或报错
  }
}

onMounted(loadList);
</script>
