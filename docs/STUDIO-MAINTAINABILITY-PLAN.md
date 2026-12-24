# 前端可维护性规范｜目录、依赖与边界

适用于所有自有 `plugins/workbench-*` 的页面、设置分区、总控台/侧栏、业务面板、样式与前端纯逻辑，也适用于记忆、知识库、商务/审核等内置业务插件。第三方扩展、DSH 官方源码与生成的团队预设包不在改造范围，只通过公开插槽/API 适配。新增功能从第一行起按本规范组织，存量文件按职责增量治理，不在长入口里继续堆新功能。

先读[组件库与复用手册](COMPONENT-LIBRARY.md)、[开发指南 4.8–4.9](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制)与 [UI 设计规范第 7 节](UI-DESIGN-SPEC.md#7-可维护性结构规范)。强制门禁以 `scripts/architecture/` 为准；本文件说明如何组织代码与评审。

## 1. 目录分层与职责

```text
页面入口/注册/组合/作用域 key
  ├─ views/          受控展示：只接收数据与回调，不直接读写宿主存储、不自己发请求
  ├─ hooks/          交互状态、生命周期、保存队列、订阅清理、请求竞态保护
  ├─ model.ts        纯函数：校验、归一化、格式化、派生数据（不依赖 React/DOM/宿主）
  ├─ options.ts      选项、枚举、展示名、稳定 ID、默认值（与业务规则分离）
  ├─ examples.ts     示例、教程、演示文案（与真实数据/正式回执物理分离）
  └─ columns.tsx     业务表格列定义；事件回调由页面/Hook 注入
```

- **入口只做组合。** 不要把表单、列表、弹窗、请求、归一化全写回一个文件，也不要把巨石换名成 `useMegaPage.ts`，或把整个 context 与几十个 setter 打包传给视图。
- **纯逻辑与视图分离。** 跨端校验已有 `shared/studio-domains/` 时以它为准；配置只描述展示与业务选项，不开启权限、不替换服务、不读取密钥。
- **数据与状态归页面/Hook。** 读写、冲突、取消、自动保存与历史由既有控制器/Hook 持有；视图只接数据和意图回调。共享组件不访问宿主存储、不发模型请求。
- **单一可写来源。** 迁移后删除旧实现或保留明确的薄 facade，不双写两套可写逻辑；保留既有对外入口、历史键、`pageId + spaceId + projectId` 隔离与交付链路。
- **避免无意义的机械拆分。** 不为凑行数切碎逻辑，不新建 `ui08`、`stage4`、`restored2` 等批次目录；业务目录按能力命名。

## 2. 既有公共层与复用入口

- 通用控件唯一入口：`shared/workbench-ui/client/ui.tsx`（实现拆在 `ui/*`），样式唯一来源 `shared/workbench-ui/client/tokens.css`。契约与用法见[组件库手册](COMPONENT-LIBRARY.md)与 [UI 设计规范第 7 节](UI-DESIGN-SPEC.md#7-可维护性结构规范)。
- 创作页外壳/交接：`plugins/workbench-brand/src/client/studios/restored/shared/restored.tsx` 及 `shell/`，只做 `RestoredRoot/RestoredHeader/RestoredBody` 与分栏/交接。
- 工坊业务组合：`restored/shared/studio-ui.tsx` 提供 `StudioSection`、`StudioSteps`、`StudioActionBar`、`StudioDataTable`；不包一层公共控件壳。
- 工坊历史与剪贴板：`restored/shared/history.tsx` 及 `history/` 保留既有草稿/版本/交付链路；复制统一调用 `studios/clipboard.ts` 的 `copyTextToClipboard` 并按 `.ok` 判断结果，空白是否 `trim` 由调用方决定。
- 同业领域组件：`visual/`、`providers/panels/`、`sidebar/panels/`、`stage3/home/`、`knowledge/`、`memory/` 等留在所属领域；跨插件复用只通过稳定公开模块/类型。
- 提升公共组件前必须满足：至少两个真实消费者；语义、无障碍与状态生命周期一致；状态归页面；纯逻辑与行为/SSR 测试可验；单一来源；可分批回退。只有一个消费者时留在业务目录。

## 3. 控件与样式规则

- **公共控件唯一入口。** 标准按钮、输入、文本域、搜索、选择、分段、复选、开关、弹层一律从 `shared/workbench-ui/client/ui.tsx` 导入。`CheckboxGroup` 用于多选组，`Segmented` 的 `appearance="toolbar"`/`mode="toggle"`（可 `allowClear`）用于工具栏与筛选。`Button` 仅 `variant=primary|secondary`、`tone=neutral|danger`、`size=md|sm`；`IconButton` 只留 `tone/size` 与必填 `label`。
- **领域行/卡式交互用 `Pressable`。** 它是无皮肤公共原语，可挂领域类实现自定义行、卡、链接式按钮与图标芯片；不得把领域皮肤类挂到有皮肤的公共控件上，也不得在公共按钮上挂领域 `*btn*` 类。
- **样式所有权。** `tokens.css` 是控件外观唯一来源；`--wb-*` 只定义在 `.wb-ui`，`RestoredRoot` 自带 `wb-ui`，页面不得另补。工坊 CSS 只做布局与领域可视化，禁止 `.wb-*` 非布局覆盖、跨类皮肤、裸 `button/input/textarea/select` 重置。`*.shared-controls.css` 仅保留布局适配。
- **零存量验收。** `button-skin` 与 `control-skin` 当前均为 0 违规；新增违规即失败，不再保留历史豁免。规则与命令见 [架构门禁说明](../scripts/architecture/README.md) 与[开发指南 4.9](DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁)。
- **作用域与主题。** CSS 跟随组件/页面归属，作用域根类 + 语义令牌；同时覆盖 `html.dark` 与 `body[data-ds-dark-theme]`。不改 `:root`、`body`、第三方类或脆弱哈希类名。动态样式、监听、定时器、订阅随卸载或 `ctx.effect` 释放；不新增第二份业务数据存储。
- **不手改产物。** `lib/client.js`、打包后的 `index.js` 由 `npm run build` 生成；预览包由 `node scripts/build-workbench.mjs workbench-views` 单独构建。

## 4. 交互、数据与边界

- **官方能力不替换。** 主对话、右侧分屏、成员/工作群挂载官方对话组件；演示与正式模式共用唯一官方悬浮输入框（`no996.stage3.composer`）；不新建聊天窗口、第二发送器、调度器或假审批。
- **确认与提示。** `Dialog`/`ConfirmDialog` 保持单一确认状态、取消/Esc 不写入、关闭归还焦点；业务确认由控制器记录待执行动作与目标版本，确认时重新校验。普通错误/同步冲突用 `StudioToastStack` 或既有宿主通知，不在正文顶部堆常驻红框。全屏提词器、3D 监视器与画布浮层有独立键盘/计时/滚动锁，不复用普通弹层。
- **加载、空态与故障。** 控制面 L1 与官方 L2 保留，品牌层不叠加整页“正在连接工作空间”第三层。加载用内容区 `SkeletonRows`，失败用 `Banner` + 重试并保留输入，空态如实展示。空间上下文请求单飞、失败可重试、成功后缓存；同一页面的跨 bundle 请求合并为一次（品牌侧栏与受保护左栏共用同一网络请求）。
- **结果真实。** 示例只在显式选用后填入且先确认覆盖，不混入真实历史/交付/模型结果；AI 动作走既有 `studio-actions` 与执行桥，图片认官方回执与附件，不伪造成功或回执。
- **页面与插件边界。** 不改 `node_modules`、DSH Runtime 或官方安装包；不改受保护只读源码 `plugins/workbench-sidebar/src/client/**`；离线预览只接合成数据，不进入默认生产启动。手机端不做适配（待定）；`960px`/`700px` 仅桌面窄窗口。

## 5. 文件规模与评审

- 新增页面入口目标约 300 行以内，新增模块原则上不超过 500 行；超过 500 行须在评审中说明不能按职责拆分的原因，超过 1,000 行先给拆分方案再合入。行数是预警，不是机械切碎或全仓格式化的理由。
- 新功能开工前先查现有控件与工具，列出复用点；需要新的公共抽象时写明真实消费者、props/回调契约、受控边界与失败/空态。没有第二个真实消费者就留在领域目录。
- 新功能 Definition of Done：
  1. 入口、视图、Hook、纯逻辑、配置职责清楚，无 mock/示例/长教程混入正式数据。
  2. 复用已有控件/工具；所有标准控件来自公共入口，领域样式不覆盖控件皮肤。
  3. 纯逻辑有单元测试，关键交互有 SSR/浏览器行为测试，至少覆盖空态、失败、取消/重试、作用域切换或竞态（适用时）；源码字符串断言只用于稳定边界，不代替行为测试。
  4. `npm run typecheck`、相关测试与门禁通过；修改静态前端后运行 `npm run build` 并重启对应 Host 刷新验证。
  5. 迁移后删除旧实现或只保留薄 facade，不保留双写副本；公开入口、历史键、空间/项目/页面隔离、官方聊天与唯一输入框、权限与交付链路保持兼容。

## 6. 验证与证据

按变更范围选择命令，改公共层或面板时至少执行：

```sh
npm run typecheck
npm run test:panel-reuse
npm run test:panel-reuse -- --panel <id>
npm run test:architecture
node --experimental-strip-types --test tests/local/architecture/*.test.mjs
# 工坊改动按影响面补充，例如：
node --experimental-strip-types --test \
  tests/local/rework/restored-studios.test.mjs \
  tests/local/rework/studios.test.mjs \
  tests/local/rework/studio-strategy-domain.test.mjs \
  tests/local/rework/studio-social-domain.test.mjs \
  tests/local/rework/studio-editorial-domain.test.mjs \
  tests/local/rework/studio-scripts-domain.test.mjs
# 修改自有静态前端后
npm run build
node scripts/build-workbench.mjs workbench-views
```

- **测试断言跟真实归属走。** 组件迁到子模块后，把源码断言更新到新归属并补真实渲染/交互断言；禁止删断言、用注释凑关键字或放宽扫描范围过关。
- **不得自动刷新基线。** `config/architecture-baseline.json` 与 `config/panel-registry.json` 的基线只在人工评审后通过 `node scripts/architecture/update-baseline.mjs` 更新；发现回归先修代码或样式，不用刷新基线掩盖。
- **区分验证层级。** 静态门禁、TypeScript、纯 Node/SSR、构建成功不等于浏览器视觉/键盘/深浅色/窄屏通过，也不等于真实模型或真实 Host 验收。这些实测需另行授权，在隔离临时 `--home` 与合成数据下进行，记录实际通过项、环境失败与未测项。不读取个人数据根或凭据，不提交、推送或发布（除非另行明确授权）。
