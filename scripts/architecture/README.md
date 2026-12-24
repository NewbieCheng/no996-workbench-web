# 架构门禁（`scripts/architecture/`）

纯 Node + TypeScript Compiler API 的静态门禁：不启动浏览器、不调用真实模型、不读取或写入业务数据。

| 命令 | 作用 |
|---|---|
| `npm run test:panel-reuse` | 全量登记表核对 + 逐面板两项复用率 + 按钮/控件皮肤零违规门禁与基线比较 |
| `npm run test:panel-reuse -- --panel <panel-id>` | 只跑一个面板；未知 ID 退出码 2 |
| `npm run test:panel-reuse -- --json` | 输出机器可读 JSON（`npm run --silent ... -- --json` 可避免 npm 自身横幅混入 stdout） |
| `npm run test:architecture` | 依赖 / 模块循环 / 文件规模 + 登记表核对 + 未归属生产 UI 全局复用守卫 + 包含全部逐面板复用检查；任一项失败非零退出 |
| `npm run test:architecture -- --json` | 架构门禁 JSON（同上，建议 `npm run --silent`） |
| `node --experimental-strip-types --test tests/local/architecture/*.test.mjs` | 纯 Node 正反例与真实仓库基线测试 |
| `node scripts/architecture/update-baseline.mjs` | **人工评审后**才可运行的基线刷新工具；门禁本身从不自动刷新基线 |

## 1. 面板登记表 `config/panel-registry.json`

单一事实源。每条面板包含：`id`、`label`、`plugin`、`kind`、`surface`、`entry`、`roots`（可选 `excludes`）、`expectedPageIds`、`registrations`、`baseline`、`compositeSlots`（无适用位时附 `compositeNotApplicableReason`）、`exceptions`、`strict`、`migrated`、`legacy`。

- `kind`：`studio`（17 个创作页，含合并路由 `position`）、`panel`（总控台/任务中心/团队/项目/面板/合规审核/商务提案/记忆/知识库）、`settings`（真实 `settings.section` 面板 `no996-brand`、`no996-extensions-guide`）、`preview-host`（仅开发显式挂载的预览宿主 `no996.workbench.views`）、`preview`（27 个离线预览页面，`id` 为 `preview:<register pageId>`，与生产分榜）。
- 源码自动核对：
  - `plugins/workbench-brand/src/client/studios/pages.ts` 的 `INPUTS` 解析创作页 ID/名称，与 `kind=studio` 的 `expectedPageIds` 双向一致。
  - `src/features/super-workbench-pages/<group>/register.{ts,tsx}` 的**默认导出**必须为 `defineSuperPages(...)` 或数组字面量；ID 集合必须与 `src/features/super-workbench/model.ts` 的 `definitions` 双向一致且不重复。
  - 预览 `roots` 使用 `src/features/super-workbench-pages/{previewGroup}` 占位符，按 `pageId → 实际 register 所在目录` 解析，**不锁定旧 `ui02/ui05/ui06` 目录名**；目录名与逻辑组（`operations`/`content-studios`/`media-studios`）不一致时只给出待迁移 warning。
  - 插件客户端 AST 收集 `main` / `sidebar.panellist` / `settings.section` 注册（含 `STUDIO_PAGES` 循环、部门循环、静态常量与 nav 目录），任何未登记的源码面板注册都失败；登记但源码不存在的注册/入口/根目录也失败。
- 历史欠账：`legacy: true`、`strict: false` 机制仅为未来经审批的过渡保留；当前登记面板（生产与离线预览分榜）全部为 `strict: true`、`migrated: true`、`legacy: false`，未豁免违规基线为 0，新增面板同样必须严格零违规/零缺失，否则登记表与逐面板校验失败。严格面板不接受任何未豁免违规/缺失组合位。

### 容忍例外（`exceptions`）

仅用于专用能力（如原生文件选择）。每项必须有 `id`、`file`、`tag`（原生标签或组件符号）、`reason`、`owner`、`approvedBy`、`expiresAt`（`YYYY-MM-DD`，UTC 当天之后有效）。过期、未审批、字段缺失、文件不存在或匹配不到任何当前违规（stale/unknown）都会失败并列出位置；例外命中点进入报告 `exemptions` 且不计入违规数。

### 已审核适配器（`approvedAdapters`）

默认空数组。每项形如 `{ "symbol": "...", "module": "...", "evidence": { "reviewer": "...", "decision": "...", "rationale": "...", "tests": ["..."] } }`；缺证据或重复定义会失败。只有真实使用且解析到该模块该符号的调用点才计分子。**禁止为了通过测试临时把包装器塞进此清单**；需先验证语义、键盘/焦点/取消行为等价并留下测试证据。

## 2. 两项复用率

### 指标一：标准基础控件复用率

- 扫描面板 `roots` 下的 TS/TSX/JS（不含生成产物、`.d.ts`），使用 TypeScript AST，真解析 import、import 别名、命名空间成员、再导出链、本地 `const x = Imported` 别名与 `React.createElement`/`createElement` 调用。
- 分子：解析到 `shared/workbench-ui/client/ui.tsx` 或 `shared/workbench-ui/client/ui/*` 导出的标准控件（Button/IconButton/Pressable/Segmented/SearchField/Input/TextArea/Checkbox/Switch/Select/MenuButton/Dialog/ConfirmDialog/SideSheet）或 `approvedAdapters` 的 JSX 调用点。
- 分母：所有适用点 —— 原生 `button/input/textarea/select/option`（含 `createElement('button')`）；以及来自非认可来源、名称与标准控件同名/近似（上述名称 + Switch/TextField/TextAreaField/SelectField/Dropdown/Modal/Drawer/Radio/RadioGroup/Slider/Toggle/Combobox/Popover 等）或包装器命名（`Kit*`/`Restored*`/`Base*`/`Shared*` + 标准控件后缀）的 JSX 调用点。
- 不计分子：同名不同源、本地同名组件、复制 JSX/CSS 后改名（其内部原生标签仍计入违规）、只使用共享颜色变量、stub 包装、`createElement` 绕过（`createElement(共享Button)` 也不计分子并记为 `create-element-bypass`）、`lucide-react` 图标同名（如 `Radio` 图标，非控件库）。

### 指标二：业务组合组件复用率

- 由登记表 `compositeSlots` 逐项声明：`{ id, capability, expected: { module, symbols, mode } }`。`module` 必须真实存在，`symbols` 必须在其中声明/导出（支持同模块内部复用，如 `MarkdownReader`）。
- 每个 slot 是 1 个适用位置；只有面板归属源码中真实 JSX 调用（允许 import 别名、命名空间）解析到该模块该符号时计 1。复制同名组件、从其他源导入、只调用基础 Button 都不计。
- 无登记适用位时输出 `N/A` 并必须填写 `compositeNotApplicableReason`，不得伪造 100%。

### 按钮皮肤门禁（button-skin）

与来源复用率平行的一项子检查（不翻转 approved 状态、不污染指标一分子/分母），只看已经解析到公共模块的 `Button`/`IconButton`/`MenuButton` 调用点：

- `className` 字面量中出现非 `wb-*` 的 `*btn*` token（领域皮肤类）即违规；`wb-*` 类（含动态 `wb-btn--*`）放行。
- `variant`/`tone`/`size` 属性的全部字符串字面量（含三元表达式各分支）必须在白名单内：`primary|secondary`、`neutral|danger`、`md|sm`；属性缺失（走默认值）与无字面量的纯动态转发不计违规。
- 当前每面板 `buttonSkin.violations = 0`：计数与 `baseline.buttonSkin.violations`（缺省 0）比较，新增违规立即失败，不保留历史豁免。结果 JSON 为 `buttonSkin { violations, baseline, sites }`，未归属文件由全局守卫以 `button-skin` 规则零容忍拦截。
- 定义方 `shared/workbench-ui/client/**` 内部转发不计；已知边界与既有扫描一致：`createElement` props 与变量间接值不做静态判定。

### 控件皮肤覆盖（control-skin）

与 button-skin 平行的一项 CSS 子检查（`lib/control-skin.mjs`，正反例见 `tests/local/architecture/control-skin.test.mjs`）：JSX 来源统一不等于视觉统一，领域 CSS 若再次覆盖公共控件外观，前两项指标仍会全绿。扫描面板 `roots` 下的 `.css`（不含 `shared/workbench-ui/client/**`），三种违规：

- `control-skin`：选择器命中公共控件类（`.wb-btn`、`.wb-input`、`.wb-textarea`、`.wb-checkbox`、`.wb-select`、`.wb-seg`、`.wb-dialog`、`.wb-sheet`、`.wb-field`、`.wb-search`、`.wb-menu`、`.wb-switch`、`.wb-chip`、`.wb-banner` 等）且设置非布局属性；
- `domain-class-skin`：AST 收集挂在已批准有皮肤组件（不含无皮肤原语 `Pressable`）上的领域 `className` token，其同名 CSS 规则设置非布局属性；
- `element-control-reset`：裸元素选择器（`button/input/textarea/select`）设置非布局属性（历史页面级重置）。

纯布局属性（`LAYOUT_PROPS`：display/flex/grid/gap/width/margin/position 等）放行；`height/padding` 等尺寸/外观属性计入违规（应走公共 `size`/变体）。当前所有登记面板及未归属 CSS 的 `control-skin` 违规均为 0，逐面板基线与 `GLOBAL_CONTROL_SKIN_BASELINE` 均为空/0：新增违规立即失败，不保留历史豁免。逐面板与 `baseline.controlSkin.violations`（缺省 0）比较；未被任何面板 `roots` 覆盖的 CSS 由全局守卫按 `GLOBAL_CONTROL_SKIN_BASELINE` 做逐文件对照，表外文件必须为 0。CSS 解析为自研括号/字符串感知扫描（分组 at-rule 递归、`@keyframes` 跳过、注释不误报）；动态拼装的 className 无字符串字面量时与 button-skin 同边界、不做判定。

### 基线比较

基线存于每条面板的 `baseline.standard {numerator, denominator, violations}` 与 `baseline.composite {numerator, denominator, missing}`；按钮皮肤另有可选 `baseline.buttonSkin {violations}`（缺省 0），控件皮肤覆盖另有可选 `baseline.controlSkin {violations}`（缺省 0）。

- 历史/legacy 面板：`当前违规数 ≤ 基线违规数`、`当前分子 ≥ 基线分子`；组合位分母不得低于基线（禁止删 slot 逃逸）、缺失数不得高于基线、分子不得回退。
- `strict`/`migrated` 面板：未豁免违规必须为 0，缺失组合位必须为 0。
- 基线刷新只能人工评审后运行 `node scripts/architecture/update-baseline.mjs`；禁止自动刷新掩盖新增违规。

### 未归属生产 UI 全局复用守卫

逐面板检查只覆盖登记面板 `roots` 内的源码。为防落在面板目录之外的生产 UI（跨面板共享组件、壳层、设置片段等）重新引入原生控件或本地包装器，`test:architecture` 额外执行 `lib/global-reuse.mjs`：

- 扫描 `plugins/*/src/client/**` 与 `src/features/super-workbench*/**` 下的 `.ts/.tsx` 生产文件，排除 `.d.ts`、`*.test.*` / `*.spec.*` 与 `__tests__` / `__mocks__`；
- 已被任一登记面板 `roots` 覆盖的文件归属逐面板门禁，不在全局守卫重复计分；
- 受保护只读左栏 `plugins/workbench-sidebar/src/client/**` 为固定豁免；其余未归属文件必须零违规；
- 结果写入 JSON `globalReuse { ok, candidateFiles, coveredFiles, allowlistedFiles, scannedFiles, allowlist, violations, controlSkin }`；任何未归属文件出现原生控件、未经批准的标准控件名/包装器或 `createElement` 绕过都会失败并给出 `file:line:column`。同次扫描附带未归属 CSS 的 `control-skin` 守卫（`globalReuse.controlSkin`），验收目标为违规 0；迁移期逐文件计数只用于跟踪 `GLOBAL_CONTROL_SKIN_BASELINE` 中的待清理项，不作为长期基线，表外文件必须为 0。

候选文件、面板归属、豁免与守卫扫描的实时数量以命令输出为准，不在文档中写死；正反例见 `tests/local/architecture/global-reuse.test.mjs`。

## 3. 架构依赖 / 循环 / 文件规模

`config/architecture-baseline.json` 冻结历史违规、已有循环与超 1000 行文件快照，具体数值与文件清单以该文件为准（由 `update-baseline.mjs` 从真实扫描生成，不写死行数或清单）。

扫描范围：`shared/`、`server/`、`plugins/workbench-*/src/`（不含生成的 team-presets 源码与 `lib/` 构建产物）、`src/features/`。解析真实相对路径、`@/` 别名、再导出、字面量动态 `import()` 与 `require()`。

依赖规则：

1. `shared/**` 不得依赖 `plugins/**`、`src/features/**`、`server/**`；仅 `shared/workbench-ui/client/**` 可依赖 `react`/`react-dom`/官方 primitives，且仍不得依赖业务插件；其他 shared 文件若导入 React/官方 UI → `shared-react-outside-ui` / `shared-official-ui-outside-ui`。
2. 插件不得导入其他 `plugins/workbench-*` 内部源码（跨插件深引），允许 `shared/**`、官方包与自身。
3. 生产插件（brand/sidebar/business/memory/knowledge/team-presets）不得依赖 `src/features/**` 或预览插件 `plugins/workbench-views/**`。
4. 预览默认装载：`server/workbench-app/adapter.ts`、`bundle-registration.ts`、`shared/space-contract.ts`、`config/workbench-web.patch.yml`、`package.json` 非注释的依赖/字符串字面量不得引用 `workbench-views`、`src/features`、`super-workbench`。
5. `src/features/**` 离线预览不得依赖生产插件或 `server/**`（与配对的开发专用 `workbench-views` 插件互通允许）。
6. 不存在的本地 import（相对/`@/`）→ `missing-local-import`。
7. 模块级循环（静态 import/再导出、可识别字面量动态 import/require、自环）用 Tarjan SCC 检测；基线按排序后的文件签名冻结，新增循环或既有循环变动签名均失败。
8. 文件规模统计 `.ts/.tsx/.js/.jsx/.mjs/.cjs/.css`：>1000 行写入基线，新增超长文件或基线文件增长失败，缩减/降到 1000 以下视为改善；501–1000 行仅预警。行数按换行符计数（与 `wc -l` 口径一致），不写死任何具体行数。

`compareArchitecture` 以 `rule|file|target` 作为依赖违规稳定键：基线内违规仅报告不阻断；任何新违规、新循环、新增/增长超长文件阻断；已消失的基线项列为 resolved/improved。

## 4. 代码结构

```
scripts/architecture/
  panel-reuse.mjs              # test:panel-reuse CLI
  architecture-check.mjs       # test:architecture CLI
  update-baseline.mjs          # 人工基线刷新
  lib/core.mjs                 # TS AST 解析、本地模块解析、导出/符号追踪
  lib/reuse.mjs                # 标准控件扫描、composite slot 评估、adapter 校验
  lib/registry.mjs             # 登记表/源码注册/预览 register 发现与校验
  lib/panel-check.mjs          # 逐面板指标、例外与基线判定
  lib/global-reuse.mjs          # 未归属生产 UI 全局复用守卫（含未归属 CSS control-skin）
lib/control-skin.mjs          # 领域 CSS 控件皮肤覆盖扫描（.wb-* 直击 / 领域类交叉引用 / 元素重置）
  lib/architecture.mjs         # 依赖规则、Tarjan 循环、文件规模、基线比较
config/panel-registry.json     # 面板登记表 + 逐面板复用基线
config/architecture-baseline.json
tests/local/architecture/      # 纯 Node 正反例 + 真实仓库门禁测试
```

## 5. 已知边界（需人工复核）

- 静态调用点统计不是运行时实例数；动态属性标签、`createElement` 以外的工厂、变量间接 JSX 标签、运行时拼装导入不做全数据流推断（无法静态识别时不计分子，需人工复核）。
- `approvedAdapters` 与 `exceptions` 的语义/键盘/焦点等价、视觉表现与浏览器回归不在本门禁内；静态门禁与纯 Node/SSR 结果不替代浏览器视觉、真实模型或真实 Host 验收。
- 并发重构期间若行数、违规数或文件归属变化，基线以当前评审快照为准；集成人应在并发改动收束后重跑门禁，按现状核对配置与输出，不把旧数字当作现状。
