<template>
  <el-dialog :model-value="visible" :title="order ? '编辑出库单' : '新建出库单'"
    width="min(560px, 94vw)" destroy-on-close :show-close="!saving"
    :close-on-click-modal="!saving" :close-on-press-escape="!saving" @update:model-value="$emit('update:visible', $event)">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="88px" @submit.prevent="save">
      <el-form-item label="货主" prop="owner">
        <el-select v-model="form.owner" placeholder="请选择货主">
          <el-option v-for="item in owners" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="仓库" prop="warehouse">
        <el-select v-model="form.warehouse" placeholder="请选择仓库">
          <el-option v-for="item in warehouses" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="商品数" prop="items">
        <el-input-number v-model="form.items" :min="1" :max="9999" :precision="0" />
      </el-form-item>
      <el-form-item label="订单金额" prop="amount">
        <el-input-number v-model="form.amount" :min="0" :precision="2" :step="100" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { OutboundInput, OutboundOrder } from '../../api/outbound';

const props = defineProps<{
  visible: boolean;
  saving: boolean;
  order: OutboundOrder | null;
  owners: string[];
  warehouses: string[];
}>();
const emit = defineEmits<{ 'update:visible': [visible: boolean]; save: [data: OutboundInput] }>();
const formRef = ref<FormInstance>();
const form = reactive<OutboundInput>({ owner: '', warehouse: '', items: 1, amount: 0 });
const rules: FormRules<OutboundInput> = {
  owner: [{ required: true, message: '请选择货主', trigger: 'change' }],
  warehouse: [{ required: true, message: '请选择仓库', trigger: 'change' }],
  items: [{ required: true, type: 'integer', min: 1, message: '商品数至少为 1', trigger: 'change' }],
  amount: [{ required: true, type: 'number', min: 0, message: '请输入有效的订单金额', trigger: 'change' }],
};

watch(() => props.visible, (open) => {
  if (!open) return;
  const { owner = '', warehouse = '', items = 1, amount = 0 } = props.order ?? {};
  Object.assign(form, { owner, warehouse, items, amount });
});

async function save() {
  if (!props.saving && await formRef.value?.validate().catch(() => false)) {
    emit('save', { ...form });
  }
}
</script>
