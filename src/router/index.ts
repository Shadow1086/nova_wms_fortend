import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import OutboundPage from '../views/outbound/OutboundPage.vue';
import WavePage from '../views/outbound/WavePage.vue';
import ShipmentPage from '../views/outbound/ShipmentPage.vue';
import LoginView from '../views/LoginView.vue';
import DashboardView from '../views/DashboardView.vue';
import StatsView from '../views/StatsView.vue';
import InboundView from '../views/InboundView.vue';
import InventoryView from '../views/InventoryView.vue';
import TransView from '../views/TransView.vue';
import WarehousesView from '../views/WarehousesView.vue';
import CategoriesView from '../views/CategoriesView.vue';
import ProductsView from '../views/ProductsView.vue';
import OwnersView from '../views/OwnersView.vue';
import BackupsView from '../views/BackupsView.vue';
import { isAuthenticated } from '../utils/auth';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    group?: string;
    description?: string;
    public?: boolean;
    hideLayout?: boolean;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { title: '用户登录', public: true, hideLayout: true },
  },
  {
    path: '/',
    redirect: '/outbound',
  },
  // 总览与报表
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: DashboardView,
    meta: {
      title: '总览看板',
      group: '总览与报表',
      description: '掌握今日出入库概况、库存预警与待办作业',
    },
  },
  {
    path: '/stats',
    name: 'Stats',
    component: StatsView,
    meta: {
      title: '出入库统计',
      group: '总览与报表',
      description: '按月、季度、年及物资类别/名称统计出入库数量与金额',
    },
  },
  // 仓储作业
  {
    path: '/outbound',
    name: 'Outbound',
    component: OutboundPage,
    meta: {
      title: '出库单管理',
      group: '仓储作业',
      description: '统一管理出库单、明细、库存分配与单据打印',
    },
  },
  {
    path: '/waves',
    name: 'Waves',
    component: WavePage,
    meta: {
      title: '波次拣货',
      group: '仓储作业',
      description: '按仓库与货主组波、汇总 SKU 拣货与处理短拣',
    },
  },
  {
    path: '/shipments',
    name: 'Shipments',
    component: ShipmentPage,
    meta: {
      title: '发货管理',
      group: '仓储作业',
      description: '支持一单多包、承运商运单登记与交接实扣库存',
    },
  },
  {
    path: '/inbound',
    name: 'Inbound',
    component: InboundView,
    meta: {
      title: '入库单管理',
      group: '仓储作业',
      description: '录入入库单、确认入库增加库存并打印入库单',
    },
  },
  {
    path: '/inventory',
    name: 'Inventory',
    component: InventoryView,
    meta: {
      title: '库存查询',
      group: '仓储作业',
      description: '实时查询在库、已分配与可用库存及效期预警',
    },
  },
  {
    path: '/trans',
    name: 'Trans',
    component: TransView,
    meta: {
      title: '库存流水',
      group: '仓储作业',
      description: '按单据、SKU、批次与库位追溯每一笔库存变动',
    },
  },
  // 基础资料
  {
    path: '/warehouses',
    name: 'Warehouses',
    component: WarehousesView,
    meta: {
      title: '仓库管理',
      group: '基础资料',
      description: '维护多仓库基础信息、负责人与启用状态',
    },
  },
  {
    path: '/categories',
    name: 'Categories',
    component: CategoriesView,
    meta: {
      title: '物资类别',
      group: '基础资料',
      description: '维护物资分类目录，支持按分类统计与检索',
    },
  },
  {
    path: '/products',
    name: 'Products',
    component: ProductsView,
    meta: {
      title: '物资管理',
      group: '基础资料',
      description: '维护物资档案、分类、单价、效期规则与安全库存',
    },
  },
  {
    path: '/owners',
    name: 'Owners',
    component: OwnersView,
    meta: {
      title: '货主管理',
      group: '基础资料',
      description: '维护货主档案、联系方式与服务状态',
    },
  },
  // 系统管理
  {
    path: '/backups',
    name: 'Backups',
    component: BackupsView,
    meta: {
      title: '备份与恢复',
      group: '系统管理',
      description: '导出数据库 SQL 备份、查看备份记录与执行数据恢复',
    },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  const pageTitle = to.meta.title ? `${to.meta.title} · 星辰 WMS` : '星辰 WMS 仓储管理系统';
  document.title = pageTitle;

  const authed = isAuthenticated();
  if (to.path === '/login') {
    if (authed) {
      return { path: '/dashboard' };
    }
    return true;
  }

  if (!to.meta.public && !authed) {
    return {
      path: '/login',
      query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
    };
  }

  return true;
});
