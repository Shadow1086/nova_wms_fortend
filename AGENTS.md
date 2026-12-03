# AGENTS.md

## 项目概览

这是一个独立的 Vue 3 + Vite + TypeScript + Element Plus WMS 前端项目，页面参考原型目录 `../navo_wms_fortend/prototype/goods-outbound/index.html`。项目不依赖 Jeecg 或其他后台工程。

核心入口如下：

- `src/main.ts`：应用启动、Element Plus 和路由注册
- `src/App.vue`：全局布局、侧边菜单和页面容器
- `src/router/index.ts`：前端路由
- `src/views/outbound-demo/OutboundPage.vue`：出库单列表页
- `src/views/outbound-demo/OutboundForm.vue`：新增、编辑和查看表单
- `src/views/outbound-demo/OutboundDetail.vue`：出库单详情
- `src/views/PlaceholderPage.vue`：暂未接入后端的模块占位页
- `src/api/outbound.ts`：出库单接口契约和请求方法
- `src/views/outbound-demo/mock.ts`：当前使用的模拟数据
- `src/styles/outbound.css`：全局页面样式

## 开发命令

在 `wms-outbound-vue` 目录执行：

```bash
npm install
npm run dev
npm run build
npm run preview
```

`npm run build` 会先执行 `vue-tsc --noEmit`，再执行 Vite 构建。提交改动前至少运行一次 `npm run build`。

## 路由约定

当前路由如下：

- `/` 重定向到 `/outbound`
- `/outbound` 出库单管理
- `/inventory` 库存管理占位页
- `/shipments` 发货管理占位页
- `/waves` 波次管理占位页
- `/products` 商品管理占位页
- `/owners` 货主管理占位页

新增菜单时，需要同时更新 `src/router/index.ts` 和布局中的菜单配置，并验证点击菜单、浏览器直接访问路径、刷新页面和当前菜单高亮状态。

## 接口约定

出库单的查询、详情、新增、修改、删除和提交方法集中在 `src/api/outbound.ts`。调用页面组件时保持参数和返回结构稳定，接入真实后端时优先修改该文件，不要在页面组件中直接散落请求地址。

环境配置使用：

- `VITE_OUTBOUND_USE_MOCK`：是否启用模拟数据
- `VITE_OUTBOUND_API_BASE_URL`：后端接口基础地址

开发和生产环境文件分别是 `.env.development` 与 `.env.production`。客户端环境变量中不要写入密钥、令牌或其他敏感信息。

默认启用模拟数据。模拟数据保存在内存中，浏览器刷新后会恢复初始数据。切换到真实接口时，将 `VITE_OUTBOUND_USE_MOCK` 设为 `false`，并配置接口基础地址。

## 修改约定

- 使用 Vue 组合式 API 和现有 TypeScript 类型，保持组件职责清晰。
- 优先复用 Element Plus 组件和当前样式变量，避免引入新的 UI 框架。
- 页面交互改动应覆盖加载、空数据、校验失败、保存成功、删除确认和请求失败等状态。
- 不要把 Jeecg 配置、依赖或后台代码迁入本项目。
- 修改菜单、路由或公共布局后，同时检查桌面端和窄屏布局，避免侧边栏、面包屑和内容区出现遮挡。

## 验证清单

完成前检查：

1. `npm run build` 通过。
2. `/outbound` 可以查询、查看、新增、编辑、删除和提交出库单。
3. 侧边菜单可以跳转到所有已注册路由，直接刷新路由不会显示空白页。
4. 空数据和表单校验状态可正常显示。
5. 修改接口配置后，页面仍通过 `src/api/outbound.ts` 访问后端。
