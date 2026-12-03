<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>物资管理</h1>
        <p>维护物资主数据、分类、货主、参考单价与保质期管控属性</p>
      </div>
      <el-button type="primary" @click="openCreate">＋ 新建物资</el-button>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="物资编码 / 名称 / 条码"
            style="width: 210px"
          />
          <el-select v-model="query.categoryId" clearable placeholder="全部类别" style="width: 145px">
            <el-option v-for="c in categoryOptions" :key="c.id" :label="c.categoryName" :value="c.id" />
          </el-select>
          <el-select v-model="query.ownerId" clearable placeholder="全部货主" style="width: 145px">
            <el-option v-for="o in ownerOptions" :key="o.id" :label="o.ownerName" :value="o.id" />
          </el-select>
          <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 120px">
            <el-option label="启用" value="1" />
            <el-option label="停用" value="0" />
          </el-select>
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="records" stripe>
        <el-table-column prop="productCode" label="物资编码" min-width="115" />
        <el-table-column prop="productName" label="物资名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="类别" min-width="105">
          <template #default="{ row }">{{ row.categoryName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="ownerName" label="货主" min-width="110">
          <template #default="{ row }">{{ row.ownerName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="productSpec" label="规格" min-width="110">
          <template #default="{ row }">{{ row.productSpec || '-' }}</template>
        </el-table-column>
        <el-table-column prop="unit" label="单位" width="70" align="center" />
        <el-table-column label="参考单价" width="105" align="right">
          <template #default="{ row }">&yen;{{ Number(row.unitPrice || 0).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="效期管控" width="96" align="center">
          <template #default="{ row }">
            <el-tag :type="isExpiryOn(row.isExpiryControlled) ? 'warning' : 'info'" size="small" effect="light">
              {{ isExpiryOn(row.isExpiryControlled) ? `${row.shelfLife || '-'}天` : '不管控' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="84">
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
          <el-empty description="暂无物资数据" :image-size="72" />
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
      :title="editingId ? '编辑物资' : '新建物资'"
      width="680px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
        <div class="form-grid">
          <el-form-item label="物资编码" prop="productCode">
            <el-input v-model.trim="form.productCode" placeholder="SKU 编码" />
          </el-form-item>
          <el-form-item label="物资名称" prop="productName">
            <el-input v-model.trim="form.productName" placeholder="物资名称" />
          </el-form-item>
          <el-form-item label="商品条码">
            <el-input v-model.trim="form.productBarcode" placeholder="选填条码" />
          </el-form-item>
          <el-form-item label="物资类别" prop="categoryId">
            <el-select v-model="form.categoryId" clearable placeholder="选择类别" style="width: 100%">
              <el-option v-for="c in categoryOptions" :key="c.id" :label="c.categoryName" :value="c.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属货主" prop="ownerId">
            <el-select v-model="form.ownerId" clearable placeholder="选择货主" style="width: 100%">
              <el-option v-for="o in ownerOptions" :key="o.id" :label="o.ownerName" :value="o.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="计量单位">
            <el-input v-model.trim="form.unit" placeholder="如 件 / 盒 / 台" />
          </el-form-item>
          <el-form-item label="参考单价">
            <el-input-number v-model="form.unitPrice" :min="0" :precision="2" :step="1" style="width: 100%" />
          </el-form-item>
          <el-form-item label="规格型号">
            <el-input v-model.trim="form.productSpec" placeholder="如 250ml*12" />
          </el-form-item>
          <el-form-item label="品牌">
            <el-input v-model.trim="form.productBrand" placeholder="选填品牌" />
          </el-form-item>
          <el-form-item label="效期管控">
            <el-select v-model="form.isExpiryControlled" style="width: 100%">
              <el-option label="否" value="0" />
              <el-option label="是 (FEFO)" value="1" />
            </el-select>
          </el-form-item>
          <el-form-item label="保质期 (天)">
            <el-input-number v-model="form.shelfLife" :min="0" :precision="0" style="width: 100%" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="form.status" style="width: 100%">
              <el-option label="启用" value="1" />
              <el-option label="停用" value="0" />
            </el-select>
          </el-form-item>
        </div>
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
  createProductApi,
  deleteProductApi,
  getCargoOwnerOptionsApi,
  getCategoryOptionsApi,
  listProductsApi,
  updateProductApi,
  type CargoOwnerItem,
  type CategoryItem,
  type ProductItem,
} from '../api/basic';

const loading = ref(false);
const saving = ref(false);
const records = ref<ProductItem[]>([]);
const total = ref(0);

const categoryOptions = ref<CategoryItem[]>([]);
const ownerOptions = ref<CargoOwnerItem[]>([]);

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  keyword: '',
  categoryId: '',
  ownerId: '',
  status: '',
});

const dialogVisible = ref(false);
const editingId = ref('');
const formRef = ref<FormInstance>();
const form = reactive({
  productCode: '',
  productName: '',
  productBarcode: '',
  categoryId: '',
  ownerId: '',
  unit: '件',
  unitPrice: 0,
  productSpec: '',
  productBrand: '',
  isExpiryControlled: '0',
  shelfLife: 0,
  status: '1',
});

const rules: FormRules = {
  productCode: [{ required: true, message: '请输入物资编码', trigger: 'blur' }],
  productName: [{ required: true, message: '请输入物资名称', trigger: 'blur' }],
};

function isEnabled(status?: string): boolean {
  return status === '1' || status === 'ACTIVE';
}

function isExpiryOn(val?: string): boolean {
  return val === '1' || val === 'Y' || val === 'true';
}

async function loadOptions(): Promise<void> {
  const [categories, owners] = await Promise.all([
    getCategoryOptionsApi().catch(() => []),
    getCargoOwnerOptionsApi().catch(() => []),
  ]);
  categoryOptions.value = categories;
  ownerOptions.value = owners;
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listProductsApi({
      pageNo: query.pageNo,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      categoryId: query.categoryId || undefined,
      ownerId: query.ownerId || undefined,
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
  query.categoryId = '';
  query.ownerId = '';
  query.status = '';
  loadList();
}

function openCreate(): void {
  editingId.value = '';
  form.productCode = '';
  form.productName = '';
  form.productBarcode = '';
  form.categoryId = '';
  form.ownerId = ownerOptions.value[0]?.id || '';
  form.unit = '件';
  form.unitPrice = 0;
  form.productSpec = '';
  form.productBrand = '';
  form.isExpiryControlled = '0';
  form.shelfLife = 0;
  form.status = '1';
  dialogVisible.value = true;
}

function openEdit(row: ProductItem): void {
  editingId.value = row.id;
  form.productCode = row.productCode;
  form.productName = row.productName;
  form.productBarcode = row.productBarcode || '';
  form.categoryId = row.categoryId || '';
  form.ownerId = row.ownerId || '';
  form.unit = row.unit || '件';
  form.unitPrice = Number(row.unitPrice) || 0;
  form.productSpec = row.productSpec || '';
  form.productBrand = row.productBrand || '';
  form.isExpiryControlled = isExpiryOn(row.isExpiryControlled) ? '1' : '0';
  form.shelfLife = Number(row.shelfLife) || 0;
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
      productCode: form.productCode,
      productName: form.productName,
      productBarcode: form.productBarcode || undefined,
      categoryId: form.categoryId || undefined,
      ownerId: form.ownerId || undefined,
      unit: form.unit || '件',
      unitPrice: form.unitPrice,
      productSpec: form.productSpec || undefined,
      productBrand: form.productBrand || undefined,
      isExpiryControlled: form.isExpiryControlled,
      shelfLife: form.shelfLife || undefined,
      status: form.status,
    };
    if (editingId.value) {
      await updateProductApi(editingId.value, payload);
      ElMessage.success('物资信息已更新');
    } else {
      await createProductApi(payload);
      ElMessage.success('物资已创建');
    }
    dialogVisible.value = false;
    await loadList();
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: ProductItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除物资「${row.productName}」吗？`, '删除确认', {
      type: 'warning',
    });
    await deleteProductApi(row.id);
    ElMessage.success('物资已删除');
    await loadList();
  } catch {
    // 取消或报错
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
</style>
