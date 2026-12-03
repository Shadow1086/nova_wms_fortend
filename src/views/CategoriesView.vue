<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>物资类别</h1>
        <p>维护物资分类目录，支持按分类检索物资与统计出入库</p>
      </div>
      <el-button type="primary" @click="openCreate">＋ 新建类别</el-button>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="类别编码 / 类别名称"
            style="width: 220px"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 130px">
            <el-option label="启用" value="1" />
            <el-option label="停用" value="0" />
          </el-select>
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="records" stripe>
        <el-table-column prop="categoryCode" label="类别编码" min-width="130" />
        <el-table-column prop="categoryName" label="类别名称" min-width="180" />
        <el-table-column label="上级类别" min-width="150">
          <template #default="{ row }">{{ parentName(row.parentId) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="isEnabled(row.status) ? 'success' : 'danger'" effect="light">
              {{ isEnabled(row.status) ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无物资类别数据" :image-size="72" />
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
      :title="editingId ? '编辑物资类别' : '新建物资类别'"
      width="480px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="类别编码" prop="categoryCode">
          <el-input v-model.trim="form.categoryCode" placeholder="例如 CAT-01" />
        </el-form-item>
        <el-form-item label="类别名称" prop="categoryName">
          <el-input v-model.trim="form.categoryName" placeholder="例如 办公设备" />
        </el-form-item>
        <el-form-item label="上级类别">
          <el-select v-model="form.parentId" clearable placeholder="顶级类别 (0)" style="width: 100%">
            <el-option label="顶级类别" value="0" />
            <el-option
              v-for="c in categoryOptions"
              :key="c.id"
              :label="c.categoryName"
              :value="c.id"
              :disabled="c.id === editingId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="1" />
            <el-option label="停用" value="0" />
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
  createCategoryApi,
  deleteCategoryApi,
  getCategoryOptionsApi,
  listCategoriesApi,
  updateCategoryApi,
  type CategoryItem,
} from '../api/basic';

const loading = ref(false);
const saving = ref(false);
const records = ref<CategoryItem[]>([]);
const total = ref(0);
const categoryOptions = ref<CategoryItem[]>([]);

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
  categoryCode: '',
  categoryName: '',
  parentId: '0',
  status: '1',
});

const rules: FormRules = {
  categoryCode: [{ required: true, message: '请输入类别编码', trigger: 'blur' }],
  categoryName: [{ required: true, message: '请输入类别名称', trigger: 'blur' }],
};

function isEnabled(status?: string): boolean {
  return status === '1' || status === 'ACTIVE';
}

function parentName(parentId?: string): string {
  if (!parentId || parentId === '0' || parentId === '-1') return '顶级类别';
  const found = categoryOptions.value.find((c) => c.id === parentId);
  return found ? found.categoryName : parentId;
}

async function loadOptions(): Promise<void> {
  categoryOptions.value = await getCategoryOptionsApi().catch(() => []);
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listCategoriesApi({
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
  form.categoryCode = '';
  form.categoryName = '';
  form.parentId = '0';
  form.status = '1';
  dialogVisible.value = true;
}

function openEdit(row: CategoryItem): void {
  editingId.value = row.id;
  form.categoryCode = row.categoryCode;
  form.categoryName = row.categoryName;
  form.parentId = row.parentId || '0';
  form.status = row.status || '1';
  dialogVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  saving.value = true;
  try {
    const payload = {
      categoryCode: form.categoryCode,
      categoryName: form.categoryName,
      parentId: form.parentId || '0',
      status: form.status,
    };
    if (editingId.value) {
      await updateCategoryApi(editingId.value, payload);
      ElMessage.success('物资类别已更新');
    } else {
      await createCategoryApi(payload);
      ElMessage.success('物资类别已创建');
    }
    dialogVisible.value = false;
    await Promise.all([loadOptions(), loadList()]);
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: CategoryItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除物资类别「${row.categoryName}」吗？`, '删除确认', {
      type: 'warning',
    });
    await deleteCategoryApi(row.id);
    ElMessage.success('物资类别已删除');
    await Promise.all([loadOptions(), loadList()]);
  } catch {
    // 取消或报错（后端会拦截有下级或物资引用的类别）
  }
}

onMounted(async () => {
  await loadOptions();
  await loadList();
});
</script>
