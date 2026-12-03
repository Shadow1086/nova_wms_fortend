<template>
  <aside v-loading="loading" class="detail-panel" :class="{ 'empty-detail': !order }">
    <template v-if="order">
      <div class="detail-heading">
        <div><b>{{ order.no }}</b><small>创建于 {{ order.time }} · {{ order.owner }}</small></div>
        <el-button text aria-label="关闭详情" @click="$emit('close')">×</el-button>
      </div>
      <div class="detail-content">
        <div class="detail-grid">
          <div><label>出库状态</label><el-tag>{{ order.status }}</el-tag></div>
          <div><label>波次单</label><b>{{ order.wave }}</b></div>
          <div><label>仓库</label><b>{{ order.warehouse }}</b></div>
          <div><label>订单金额</label><b>{{ currency.format(order.amount) }}</b></div>
        </div>
        <div class="timeline" aria-label="出库进度">
          <template v-for="(step, index) in steps" :key="step">
            <span class="timeline-step" :class="{ done: index < currentStep, current: index === currentStep }"><i class="timeline-dot">{{ index < currentStep ? '✓' : '' }}</i><small>{{ step }}</small></span>
            <i v-if="index < steps.length - 1" class="timeline-connector" :class="{ filled: index < currentStep }" aria-hidden="true"></i>
          </template>
        </div>
        <h3>商品明细 <small>{{ order.items }} 件</small></h3>
        <div v-for="product in order.products" :key="product.sku" class="sku-row">
          <div><b>{{ product.name }}</b><small>{{ product.sku }} · {{ order.owner }}</small></div>
          <div><b>{{ product.quantity }} 件</b><small v-if="product.bin">库位 {{ product.bin }}</small></div>
        </div>
        <p v-if="!order.products.length" class="empty-section">暂无商品明细</p>
        <h3>库位分配</h3>
        <div v-for="product in allocations" :key="product.sku" class="allocation">
          {{ product.bin }} · {{ product.sku }} <span>{{ product.quantity }} 件</span>
        </div>
        <p v-if="!allocations.length" class="empty-section">暂无库位分配</p>
        <h3>关联包裹</h3>
        <div v-for="item in order.packages" :key="item.no" class="sku-row">
          <div><b>{{ item.no }}</b><small>{{ item.carrier }} · {{ item.tracking }}</small></div>
        </div>
        <p v-if="!order.packages.length" class="empty-section">暂无关联包裹</p>
        <div v-if="order.status === '草稿'" class="detail-actions">
          <el-button :disabled="busy" @click="$emit('edit', order)">编辑</el-button>
          <el-button type="primary" :loading="busy" @click="$emit('submit', order)">提交审核</el-button>
        </div>
      </div>
    </template>
    <el-empty v-else description="选择一条出库单查看详情" :image-size="80" />
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { OutboundDetail, OutboundOrder } from '../../api/outbound';

const props = defineProps<{ order: OutboundDetail | null; loading: boolean; busy: boolean }>();
defineEmits<{ close: []; edit: [order: OutboundOrder]; submit: [order: OutboundOrder] }>();

const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
const steps = ['已创建', '已审核', '拣货中', '已发货'];
const allocations = computed(() => props.order?.products.filter((product) => product.bin) ?? []);
const currentStep = computed(() => {
  const status = props.order?.status;
  if (status === '已完成') return steps.length;
  if (status === '已发货') return 3;
  if (status === '拣货中') return 2;
  if (status === '待审核') return 1;
  return 0;
});
</script>
