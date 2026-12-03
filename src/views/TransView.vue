<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>库存流水</h1>
        <p>按关联单号、物资、批次、库位与时间范围追溯每一笔出入库变动</p>
      </div>
    </div>

    <section class="table-panel module-panel">
      <div class="toolbar">
        <el-form inline @submit.prevent="handleSearch">
          <el-input
            v-model.trim="query.referenceNumber"
            clearable
            placeholder="关联单号"
            style="width: 170px"
          />
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="物资名称 / SKU 编码"
            style="width: 175px"
          />
          <el-select v-model="query.transactionType" clearable placeholder="变更类型" style="width: 130px">
            <el-option label="入库 (INBOUND)" value="INBOUND" />
            <el-option label="出库 (OUTBOUND)" value="OUTBOUND" />
          </el-select>
          <el-input
            v-model.trim="query.batchNumber"
            clearable
            placeholder="批次号"
            style="width: 130px"
          />
          <el-input
            v-model.trim="query.locationCode"
            clearable
            placeholder="库位"
            style="width: 120px"
          />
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
        <el-table-column prop="transactionTime" label="发生时间" width="165" />
        <el-table-column label="变更类型" width="100">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.transactionType)" effect="light">
              {{ typeLabel(row.transactionType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="referenceNumber" label="关联单号" min-width="165">
          <template #default="{ row }">{{ row.referenceNumber || '-' }}</template>
        </el-table-column>
        <el-table-column prop="productCode" label="物资编码" min-width="115" />
        <el-table-column prop="productName" label="物资名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="batchNumber" label="批次号" min-width="110">
          <template #default="{ row }">{{ row.batchNumber || '-' }}</template>
        </el-table-column>
        <el-table-column prop="locationCode" label="库位" width="105">
          <template #default="{ row }">{{ row.locationCode || '-' }}</template>
        </el-table-column>
        <el-table-column label="数量变动" width="100" align="right">
          <template #default="{ row }">
            <strong :style="{ color: Number(row.changeQuantity) >= 0 ? '#16a34a' : '#dc2626' }">
              {{ Number(row.changeQuantity) > 0 ? `+${row.changeQuantity}` : row.changeQuantity }}
            </strong>
          </template>
        </el-table-column>
        <el-table-column prop="createBy" label="操作人" width="100">
          <template #default="{ row }">{{ row.createBy || '-' }}</template>
        </el-table-column>
        <el-table-column prop="remarks" label="备注" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.remarks || '-' }}</template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无库存流水记录" :image-size="72" />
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
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { listInventoryTransApi, type InventoryTransItem } from '../api/inventory';

const loading = ref(false);
const records = ref<InventoryTransItem[]>([]);
const total = ref(0);
const dateRange = ref<[string, string] | null>(null);

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  referenceNumber: '',
  keyword: '',
  transactionType: '',
  batchNumber: '',
  locationCode: '',
});

function typeTag(type?: string): 'success' | 'danger' | 'info' {
  if (type === 'INBOUND') return 'success';
  if (type === 'OUTBOUND') return 'danger';
  return 'info';
}

function typeLabel(type?: string): string {
  if (type === 'INBOUND') return '入库';
  if (type === 'OUTBOUND') return '出库';
  return type || '-';
}

async function loadList(): Promise<void> {
  loading.value = true;
  try {
    const res = await listInventoryTransApi({
      pageNo: query.pageNo,
      pageSize: query.pageSize,
      referenceNumber: query.referenceNumber || undefined,
      keyword: query.keyword || undefined,
      transactionType: query.transactionType || undefined,
      batchNumber: query.batchNumber || undefined,
      locationCode: query.locationCode || undefined,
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
  query.referenceNumber = '';
  query.keyword = '';
  query.transactionType = '';
  query.batchNumber = '';
  query.locationCode = '';
  dateRange.value = null;
  loadList();
}

onMounted(loadList);
</script>
