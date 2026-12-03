<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>货主管理</h1>
        <p>维护货主档案、联系人、联系方式与合作状态</p>
      </div>
      <el-button type="primary" @click="openCreate">＋ 新建货主</el-button>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="货主编码 / 货主名称 / 联系人"
            style="width: 240px"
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
        <el-table-column prop="ownerCode" label="货主编码" min-width="120" />
        <el-table-column prop="ownerName" label="货主名称" min-width="160" />
        <el-table-column prop="contactPerson" label="联系人" width="110">
          <template #default="{ row }">{{ row.contactPerson || '-' }}</template>
        </el-table-column>
        <el-table-column label="联系电话" min-width="130">
          <template #default="{ row }">{{ row.contactPhone || row.phone || '-' }}</template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" min-width="160">
          <template #default="{ row }">{{ row.email || '-' }}</template>
        </el-table-column>
        <el-table-column prop="address" label="地址" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.address || '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="isEnabled(row.status) ? 'success' : 'danger'" effect="light">
              {{ isEnabled(row.status) ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无货主数据" :image-size="72" />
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
      :title="editingId ? '编辑货主' : '新建货主'"
      width="620px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
        <div class="form-grid">
          <el-form-item label="货主编码" prop="ownerCode">
            <el-input v-model.trim="form.ownerCode" placeholder="例如 OWN-001" />
          </el-form-item>
          <el-form-item label="货主名称" prop="ownerName">
            <el-input v-model.trim="form.ownerName" placeholder="例如 晨光食品" />
          </el-form-item>
          <el-form-item label="联系人">
            <el-input v-model.trim="form.contactPerson" placeholder="联系人姓名" />
          </el-form-item>
          <el-form-item label="联系电话">
            <el-input v-model.trim="form.contactPhone" placeholder="手机或座机" />
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input v-model.trim="form.email" placeholder="选填邮箱" />
          </el-form-item>
          <el-form-item label="城市">
            <el-input v-model.trim="form.city" placeholder="所在城市" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="form.status" style="width: 100%">
              <el-option label="启用" value="1" />
              <el-option label="停用" value="0" />
            </el-select>
          </el-form-item>
          <el-form-item label="资质有效期">
            <el-date-picker
              v-model="form.licenseValidDate"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
          </el-form-item>
        </div>
        <el-form-item label="详细地址">
          <el-input v-model.trim="form.address" placeholder="选填联系地址" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model.trim="form.remarks" type="textarea" :rows="2" placeholder="选填备注" />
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
  createCargoOwnerApi,
  deleteCargoOwnerApi,
  listCargoOwnersApi,
  updateCargoOwnerApi,
  type CargoOwnerItem,
} from '../api/basic';

const loading = ref(false);
const saving = ref(false);
const records = ref<CargoOwnerItem[]>([]);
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
  ownerCode: '',
  ownerName: '',
  contactPerson: '',
  contactPhone: '',
  email: '',
  city: '',
  address: '',
  licenseValidDate: '',
  remarks: '',
  status: '1',
});

const rules: FormRules = {
  ownerCode: [{ required: true, message: '请输入货主编码', trigger: 'blur' }],
  ownerName: [{ required: true, message: '请输入货主名称', trigger: 'blur' }],
};

function isEnabled(status?: string): boolean {
  return status === '1' || status === 'ACTIVE';
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listCargoOwnersApi({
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
  form.ownerCode = '';
  form.ownerName = '';
  form.contactPerson = '';
  form.contactPhone = '';
  form.email = '';
  form.city = '';
  form.address = '';
  form.licenseValidDate = '';
  form.remarks = '';
  form.status = '1';
  dialogVisible.value = true;
}

function openEdit(row: CargoOwnerItem): void {
  editingId.value = row.id;
  form.ownerCode = row.ownerCode;
  form.ownerName = row.ownerName;
  form.contactPerson = row.contactPerson || '';
  form.contactPhone = row.contactPhone || row.phone || '';
  form.email = row.email || '';
  form.city = row.city || '';
  form.address = row.address || '';
  form.licenseValidDate = row.licenseValidDate || '';
  form.remarks = row.remarks || '';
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
      ownerCode: form.ownerCode,
      ownerName: form.ownerName,
      contactPerson: form.contactPerson || undefined,
      contactPhone: form.contactPhone || undefined,
      phone: form.contactPhone || undefined,
      email: form.email || undefined,
      city: form.city || undefined,
      address: form.address || undefined,
      licenseValidDate: form.licenseValidDate || undefined,
      remarks: form.remarks || undefined,
      status: form.status,
    };
    if (editingId.value) {
      await updateCargoOwnerApi(editingId.value, payload);
      ElMessage.success('货主信息已更新');
    } else {
      await createCargoOwnerApi(payload);
      ElMessage.success('货主已创建');
    }
    dialogVisible.value = false;
    await loadList();
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: CargoOwnerItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除货主「${row.ownerName}」吗？`, '删除确认', {
      type: 'warning',
    });
    await deleteCargoOwnerApi(row.id);
    ElMessage.success('货主已删除');
    await loadList();
  } catch {
    // 取消或报错
  }
}

onMounted(loadList);
</script>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 16px;
}
</style>
