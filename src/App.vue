<template>
  <RouterView v-if="hideLayout" />
  <div v-else class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark">星</span>
        <b>星辰 WMS</b>
      </div>

      <nav class="sidebar-nav">
        <template v-for="section in navSections" :key="section.title">
          <div class="nav-caption">{{ section.title }}</div>
          <RouterLink
            v-for="item in section.items"
            :key="item.path"
            class="nav-item"
            :class="{ active: isActive(item.path) }"
            :to="item.path"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>

      <div class="sidebar-foot">星辰 WMS · 仓储管理系统</div>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <div class="topbar-title">
          <span v-if="currentGroup" class="topbar-group">{{ currentGroup }} / </span>
          <b>{{ currentTitle }}</b>
        </div>

        <div class="topbar-user">
          <span class="user-chip">{{ userAvatar }}</span>
          <span class="user-name">{{ displayName }}</span>
          <el-tag size="small" :type="roleTagType" effect="light">
            {{ roleLabel }}
          </el-tag>
          <el-button link type="danger" :loading="loggingOut" @click="handleLogout">
            退出登录
          </el-button>
        </div>
      </header>

      <div class="app-body">
        <RouterView />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getMeApi, logoutApi } from './api/auth';
import { authState, clearAuth, getRoleLabel, isAuthenticated, setUser } from './utils/auth';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: '总览与报表',
    items: [
      { path: '/dashboard', label: '总览看板', icon: '◈' },
      { path: '/stats', label: '出入库统计', icon: '◔' },
    ],
  },
  {
    title: '仓储作业',
    items: [
      { path: '/outbound', label: '出库单管理', icon: '▣' },
      { path: '/waves', label: '波次拣货', icon: '⌁' },
      { path: '/shipments', label: '发货管理', icon: '◫' },
      { path: '/inbound', label: '入库单管理', icon: '▤' },
      { path: '/inventory', label: '库存查询', icon: '◧' },
      { path: '/trans', label: '库存流水', icon: '↕' },
    ],
  },
  {
    title: '基础资料',
    items: [
      { path: '/warehouses', label: '仓库管理', icon: '⌂' },
      { path: '/categories', label: '物资类别', icon: '☷' },
      { path: '/products', label: '物资管理', icon: '◇' },
      { path: '/owners', label: '货主管理', icon: '◎' },
    ],
  },
  {
    title: '系统管理',
    items: [
      { path: '/backups', label: '备份与恢复', icon: '⛁' },
    ],
  },
];

const route = useRoute();
const router = useRouter();
const loggingOut = ref(false);

const hideLayout = computed(() => Boolean(route.meta.hideLayout));
const currentTitle = computed(() => route.meta.title || '星辰 WMS');
const currentGroup = computed(() => route.meta.group || '');

const displayName = computed(
  () => authState.user?.displayName || authState.user?.username || '未登录',
);
const userAvatar = computed(() => displayName.value.slice(0, 1));
const roleLabel = computed(() => getRoleLabel(authState.user?.role));
const roleTagType = computed(() => {
  const role = (authState.user?.role || '').toUpperCase();
  return role === 'ADMIN' || role === 'ROLE_ADMIN' ? 'primary' : 'success';
});

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(`${path}/`);
}

async function handleLogout(): Promise<void> {
  if (loggingOut.value) {
    return;
  }
  loggingOut.value = true;
  try {
    await logoutApi();
  } catch {
    // 即使后端登出接口报错，也清理本地凭证返回登录页
  } finally {
    clearAuth();
    loggingOut.value = false;
    ElMessage.success('已退出登录');
    await router.replace('/login');
  }
}

onMounted(async () => {
  if (isAuthenticated() && !authState.user) {
    try {
      const me = await getMeApi();
      setUser(me);
    } catch {
      // 401 已由请求拦截器统一处理
    }
  }
});
</script>
