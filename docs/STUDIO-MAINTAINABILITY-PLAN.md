# 工作台软件工程重构｜目录、依赖与逐面板复用率

**2026-12-24 全量迁移验收版｜`feat/no996-core` · 新根单提交。** 本文件下方“阶段一必过”及原派工/调查表保留为历史依据；以下为最终交付状态。开发时先查[组件使用手册](COMPONENT-LIBRARY.md)与[开发指南 4.9](DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁)。

## 全量迁移与清理结果（2026-12-24）

> 证据口径：纯 Node/SSR 测试、TypeScript、esbuild 静态构建与 AST 门禁。**未运行浏览器/Playwright、未调用真实模型、未做真实 Host 验收或读取真实用户数据**；视觉、键盘焦点、深浅色、窄屏与真实下载/剪贴板仍属未实测项。

### 1. 旧实现删除与共享组件统一

- **生产 28 面板全部迁移**：17 个创作页、9 个业务/资料/部门面板（含合规审核、记忆、知识库、总控台等）和 2 个设置分区全部改用 `shared/workbench-ui/client/ui.tsx`（实现位于 `ui/` 与 `ui/forms.tsx`）的 `Button / IconButton / Pressable / Segmented / SearchField / Input / TextArea / Checkbox / Switch / Select / Dialog / ConfirmDialog / SideSheet` 等公共控件；`config/panel-registry.json` 中 56 个面板全部为 `strict: true`、`migrated: true`、`legacy: false`，逐面板违规基线为 0。
- **离线预览 28 面板全部迁移**：27 个页面（`operations / content-studios / media-studios`）与 1 个预览宿主（`super-workbench` / `workbench-views`）改用同一公共控件；预览宿主通过 esbuild 文本加载器原样嵌入共享 `tokens.css`（`no996-shared-css`），`wb-ui` 作用域与 `acquireSharedStyle()` 生命周期仍独立。
- **旧实现删除**：`studios/StudioFrame.tsx`、`StudioPage.tsx`、`StudioWorkspace.tsx`、`StudioPlaceholder.tsx`、`TitlesStudio.tsx`、`MomentsStudio.tsx`、`studios/studios.css`、`design-kit/Button.tsx`、`design-kit/button.css`、`restored/shared/controls.tsx`、`restored/shared/shell/controls-model.ts` 及旧 demo 测试/辅助文件已删除；`design-kit/index.ts`、`studios/index.ts`、`restored/shared/restored.tsx` 不再导出旧包装器。活跃宿主样式提取为 `studios/host.css`，迁移适配样式提取到各页 `*.shared-controls.css`，旧选择器/旧类名（如 `kit-btn`、`restored-select`、旧 topbar 类）已清理。
- **公共库能力**：受控 `Checkbox` 与受控 `Switch`（`checked` + `onChange(checked: boolean)`，可选 `label/disabled`；样式仅在 `shared/workbench-ui/client/tokens.css`）；`Input` 支持 `inputClassName`、`TextArea` 支持 `textareaClassName`、`Select` 支持 `title` 与 `variant="toolbar"|"field"`；`APPROVED_STANDARD_SYMBOLS` 已纳入 `Switch`。左栏受保护源码 `plugins/workbench-sidebar/src/client/**` 本轮未修改。
- **预览构建**：`node scripts/build-workbench.mjs workbench-views` 成功，`lib/client.js` 865.4 KiB；`tests/local/workbench-views/plugin-static.test.mjs` 11/11，本轮新增“预览宿主控件使用共享 workbench-ui 与运行时共享令牌”用例。

### 2. 门禁与验收数据

- **逐面板复用率**（`npm run test:panel-reuse`）：56/56 面板通过、登记表问题 0、违规 0。合计标准控件 **3609/3610 = 99.97%**；生产面板 **1447/1448 = 99.93%**（唯一分母差异为合规审核 `ReviewEditor.tsx` 隐藏 `input[type=file]` 已批准例外，到期 2027-06-30）；离线预览 **2162/2162 = 100%**；业务组合 **61/61 = 100%**（36 个预览面板及 8 个无适用组合位的生产面板如实记 N/A）。
- **架构门禁**（`npm run test:architecture`）：扫描 700 个代码文件 + CSS（共 757 个源码文件）；依赖违规基线 1 → 当前 1（仅受保护左栏到 `design-kit/PlatformIcons` 的历史深引，无新增）；模块循环 0；超 1000 行文件基线 41 → 当前 39（新增 0、继续增长 0、缩减 7、消除 2）；501–1000 行仅预警 61 个。为消除迁移引入的 12 处超长文件增长，提取了 CSS 适配块到 `*.shared-controls.css` 并压缩了共享组件接入代码，未刷新门禁基线或放宽规则。
- **未归属生产 UI 全局守卫**：新增 `scripts/architecture/lib/global-reuse.mjs` 并接入 `test:architecture`；扫描 564 个候选生产 UI 文件 = 面板归属 433 + 受保护左栏豁免 16 + 未归属扫描 115，未归属文件原生控件/非公共包装器违规 **0**。`tests/local/architecture` 共 41 项通过（含全局守卫正反例）。
- **类型检查与构建**：`npm run typecheck` 三段配置（`tsconfig.local.json`、`workbench-views/tsconfig.json`、`workbench-brand/tsconfig.json`）全部通过；`npm run build` 全量构建自有插件并更新已跟踪 `lib/` 产物；`node scripts/build-workbench.mjs workbench-views` 重建预览包。
- **纯 Node / SSR 回归**：显式清单排除浏览器/Playwright 文件后，91 个 `tests/local/rework` 文件共执行 **614** 项，**612 通过、2 项环境失败**：`persona-knowledge-backend.test.mjs`（Windows libuv `!_wcsnicmp` 原生断言崩溃）与 `studio-official-host.test.mjs`（临时 `dsh-home` 目录创建 `EPERM`，未完成真实 Host 启动）。其余 31 个含浏览器/Playwright/宿主依赖的测试文件未运行；不能将纯 Node/SSR 通过表述为视觉、真实模型或真实 Host 验收。
- **交付状态**：按用户明确授权，本轮将 `feat/no996-core` 重写为全新根单提交并强推 `origin/feat/no996-core`；未触碰 `main` 或其他分支。

**三个阶段，五步顺序。当前只开阶段一。** 阶段内可按独占文件并行，跨阶段须先验收、再由用户单独发出[对应开工提示词](visual-v2/00-主AI开工提示词.md)。下文 P0–P3 是工程内部拆分，不是跨阶段授权。先统一组件和依赖，否则新页继续复制旧控件；再稳定[公众号与交付](公众号排版与制图工作区优化计划.md)的版本、回读和历史；最后[制图融合](visual-v2/制图工作区融合改造计划.md)沿用这套交付链。项目、权限、回执按需核对[现有台账](WORKBENCH-NEXT-STEP-PLAN.md)，不另开一轮六页重做。

**侧边栏是复用来源，不是重做对象。** 默认只读 `plugins/workbench-sidebar/src/client/` 的 `SidebarRoot.tsx`、`sidebar/`、`StudioDeliveryOverlay.tsx` 和原样式。先记录现有行、图标、菜单、折叠、搜索、键盘与拖拽行为。优先直接用原公开组件；标准按钮走公共 Button/IconButton，不照抄左栏 CSS。若右栏确需插件私有内容，由唯一公共负责人列出需改左栏的文件待确认，先测旧行为，再提取最小展示部分让两端引用同一实现。禁止重画左栏、改导航顺序与拖拽逻辑、把整个 SidebarRoot 搬去右栏。下文 P3 不授予左栏改版权限。

| 批次 | 可并行派工（每个编号一位负责人） | 放行条件 / 必须等待 |
|---|---|---|
| 1 · 阶段一：盘点与测试 | L 登记面板、依赖、现有失败和独占文件；R 实现逐面板门禁；S 盘点左右栏、按钮与插件组件 | 清单无漏项，正反例能区分真假复用，冻结接口后才迁移。 |
| 2 · 阶段一：完善现有库 | S 先接通标准按钮、下拉、确认框及一项跨位置复用；A 按接口迁移合规样板 | 两处真实消费者；左栏行为不变，右栏一次操作只触发一次，合规取消不写入。 |
| 3 · 阶段一：批量代码升级 | D 单独迁预览目录；其余按 §0.4–0.5 分面板迁控件、拆职责、清依赖。公众号和制图只做工程兼容，不改业务；L 更新后续派工路径 | 27 个预览 ID 不变；新增和迁移范围两项均达标，未迁存量逐项列明且不增长。交付可用组件入口、测试命令、调用示例、迁移映射和批验报告，停下。 |
| 4 · 阶段二：公众号与交付 | H 修标题正文、快照与回读；W 并行做纯排版和旧稿测试，H 契约通过后接线 | 验证三套版式、换样式零调用、复制降级、旧稿、历史和失败恢复；图片回填留阶段三。交付接口与样例后停下。 |
| 5 · 阶段三：制图与总验 | 复用 H 契约，G/C 对齐字段，06 盘点资源，C → U，U + 06 + L → 01；单图通过后并行 02/03/04，03+04 接口通过再做 05，W/X 只接图位 | 授权后先验证 01 真实回图、指定图位、重开和下载摘要一致。未通过不得扩页。L 集成，R 复验三阶段全部受影响面板。 |

**每批交接与批量验收**

1. L 派卡：`批次/任务号｜面板 ID 与位置｜唯一负责人｜精确可写文件(含测试)｜只读复用源和符号｜前置任务｜验收动作｜回退办法`。先登记再认领；同文件、共享样式、公共导出、聚合测试和构建产物禁止多人写。子 AI 只跑定向测试，公共缺口退回 S/L。任务状态：待领取 → 执行中 → 待集成 → 待复验 → 通过 / 退回 / 阻塞。
2. R 按 §0.2 对每张卡验收两项分子/分母、例外、依赖和行为；L 在同一集成版本复跑受影响消费者、类型检查、相关测试与构建（命令见 §0.5）。每批输出一张表：`批次｜任务/面板/位置｜基线→当前两项复用率｜实际复用符号｜行为证据｜失败/未测｜结论/返工人`。不得用全仓平均数或子 AI 自报代替结果。
3. 每阶段结束重跑全量面板静态检查，分列已有和新增失败。失败退原负责人，修后重测本项及下游。**当前不跑浏览器回归；视觉和浏览器证据标待授权。真实模型调用另需授权。** 代码验收与实测分列，不自动进入下一阶段。不提交、不推送、不发布。

## 阶段一必过：先裁定复用来源，再计算复用率

**复用测试只验证是否用了已认可的实现，不能替用户判断审美。** S 负责查原实现与候选，R 独立核验证据，L 决定技术接入；用户认可的外观或交互要改变，必须先请用户确认。不得由候选作者自行批准。具体左栏基准见[组件手册开头](COMPONENT-LIBRARY.md)。

1. **开写前认领能力。** 在同一任务板按“用户动作＋状态含义＋必要行为”建唯一能力项，不按文件名或左右位置重复建。记录 `能力 ID｜现用源路径与符号 O｜消费者及位置｜状态/样式来源｜必保行为｜负责人｜状态`。查公开入口、插件私有实现、调用方、CSS 与测试；同一项已有负责人，后来者只提缺口或写独立测试，不再造一版。
2. **出现双版本先停覆盖。** 保留现场，分别记录 A/B 的改动范围、接口和调用方；不得后写覆盖先写、删除他人版本或把两套都接到生产。用同一份合成数据、相同状态和同一组断言对照 O/A/B。每项只填通过、失败、未验证、不适用，并附证据；没有基准时由 L 先确定验收例子。
3. **先淘汰，再择优。** 语义错误、丢状态、键盘不可用、一次点击触发两次、数据串位、跨插件私引、复制实现或覆盖全局样式，任一项即不合格。关键项未验证不能替换 O。合格者依次比较：直接复用无改动 → 兼容扩展原实现 → 提取两处真实使用的最小共同部分 → 确无等价实现才新建。相同条件优先原版、影响消费者更少、回退更简单者。若 A 只改善行为、B 只改善外观，分别举证，仅移植已批准的差异到一个源并重测，禁止拼接两套状态管理。
4. **例：右栏需要类似左栏的入口。** A 直接用带箭头的 NavRow 却丢失当前页；B 复制左栏 JSX/CSS 并自存 active。A 语义不符，B 假复用且可能不同步，均不采纳。若确为导航，保留左栏为基准，经确认才提取受控行展示，当前项由宿主传入；若仅打开详情，则直接用 NavRow。无权改左栏时保留原版，记录跨栏提取待确认，不让 AI 偷复制。
5. **冻结裁定与验收。** 每项交付 `能力 ID｜O/A/B 证据｜采用源及理由｜拒绝原因｜允许的适配器｜受影响面板｜待确认｜回退点`。标明“已认可 / 待验证 / 不采用”，只把已认可来源写入门禁映射。L 串行接线，R 重测所有消费者。替换来源需复审，不得为通过测试临时修改认可名单。确认无调用后才按授权清理旧实现。

**统计防误判**：插件内复用、跨插件复用分别标注，不能把前者说成后者。左栏三个调用位置追到同一 renderRow，按位置列出，定义只审一次，不按菜单条数累计。认可它承担导航组合不等于豁免内部所有原生按钮；专用项逐点审查，基础控件与组合分开计。只共用颜色变量算样式一致，不算组件复用。当前语义不明、只改名、复制 JSX/CSS、独立状态仿制均不计通过。测试至少覆盖：同一来源经别名引用通过、同名不同源失败、错误语义套库失败、来源变更未经审核失败；无法静态判断的交 R 人工复核，不自动计分。

## 核心方案

### 是什么：按业务找代码，按能力复用，按面板验收

开发者找“产品中心”只需知道业务名，不必知道它是哪批 UI、在哪一栏显示。一个业务只有一个数据与动作来源；左栏、右栏、主区和抽屉是展示位置，不是四套实现。优先复用最早已验证的可用实现，先查消费者与行为测试，不按新旧年份选优，不把旧预览整页接入生产。

### 为什么：临时分工变成了长期目录，测试还锁住了旧名字

- **预览与生产容易认错。** [旧页面契约](../src/features/super-workbench/page-contract.ts)按 UI 批次分组。当前实际仅余 `ui02/05/06`，共 36 个文件、每组 9 个离线预览。旧 Vite 自动发现，[预览插件注册](../plugins/workbench-views/src/client/registry-shim.ts)和[构建](../plugins/workbench-views/scripts/build-client.mjs)却显式列路径，[测试](../tests/local/workbench-views/plugin-static.test.mjs)还匹配目录与导入文本。单改目录会断链。三组分别有 50、39、85 个原生四类 JSX 点，未见直接导入 workbench-ui；这 174 处与下方 417 文件统计分开，不代表零复用。
- **位置和能力混在一起。** 插槽注册、取数、布局和交互挤在入口里，想把某个列表放到右栏容易连导航和监听一起复制。已有正例：[知识库](../plugins/workbench-knowledge/src/client/index.tsx)在主区和右栏使用 MarkdownReader（871、4241 行），右栏不可用时保留抽屉路径。复用内容，不复制整个侧栏。
- **缺统一验收单位。** 仅统计标签、导入次数或全仓均值，会遗漏同名自绘控件、重复业务组件和未登记面板。已有库和旧测试不能替代逐面板验收。

### 准备怎么做：先锁行为和依赖，再迁目录与实现

**目标树（按需建目录，非现状；花括号表示选项）**

```text
shared/
  workbench-ui/client/                 # ui.tsx 唯一基础入口；ui/ 实现，tokens.css 主题
  workbench-ui/client/patterns/        # 跨插件展示组合，例如可搜索列表、摘要行
  <业务>-contract.ts                   # 跨插件稳定数据与动作契约，不含界面
plugins/workbench-<插件>/src/client/
  index.tsx                            # 注册、挂载、释放
  surfaces/{sidebar,right-pane,main}/  # 仅位置适配、尺寸、导航与回退
  features/<业务名>/                   # 如 product-hub、legal-review、knowledge-reader
    Panel.tsx                          # 组合视图，不访问宿主
    components/                        # 本业务多位置共用的内容和动作区
    controller.ts                      # 状态、异步与取消；沿用现有服务
    model.ts                           # 纯规则；配置、样例按需独立
  studios/shared/                      # 品牌插件内多工坊共用的历史、表单、操作条
src/features/super-workbench-pages/    # 仅离线预览；不得参与生产路由
  operations/  content-studios/  media-studios/
```

**迁移映射与顺序**

1. **P0 先建清单和测试。** 从现有面板注册、路由、插槽及预览注册生成清单，用稳定业务 ID 关联入口、位置、所属插件、依赖与测试。先保存行为基线；同一面板多入口不重复造 ID。旧路径与新路径按 ID 对照，移动文件不得重置历史欠账。
2. **P0 预览单独迁。** `ui02 → operations`（总控、团队、任务等），`ui05 → content-studios`（人设、产品、文案、脚本），`ui06 → media-studios`（制图、声音、数字人等）。首批仅改分组，不重分配页面；将 `Shared/shared` 按实际导出命名，编号 CSS 与作用域同步迁。统一注册来源，核对旧 glob、插件导入、样式打包、说明和测试。断言改为原 27 个 ID 集合完全相同、各注册一次、样式可达、已移除页不复活、正式启动不加载预览；不再锁 import 拼写。禁止新建 `ui数字`、`stage数字`、`restored2` 等业务目录。
3. **P1 跨位置试点，与合规试点分开提交。** 先复用知识库阅读器和摘要，再选侧栏交付列表的一行（标题、状态、打开操作）在右栏复用。左右容器只传展示密度、数据和 `onOpen` 等意图；选中项按空间/会话/实体隔离，滚动、焦点独立。插件自己注册内容，侧栏不能导入插件页面。验证独立挂载、并列、切会话、关闭重开、插件停用、右栏不可用回退；一次点击只执行一次，不重复订阅或写入。
4. **P2–P3 生产逐业务迁。** 以 `plugins/workbench-brand/src/client/` 为根，`studios/restored/product-hub* → features/product-hub`、`studios/restored/department-studios/legal-review → features/legal-review`、`stage3` 按职责拆到 `features/{dashboard,task-center}`。侧栏插件保留容器，品牌侧栏业务归自己插件。先提取纯逻辑和视图，再接原入口，最后删旧路径、旧 CSS 和临时转发；每批保留原路由、面板 ID、草稿键和事件契约，失败按业务回退，不双写。具体范围见 0.5。

**依赖方向（箭头为允许导入）**：插件入口 → 位置适配 → 业务面板 → 本业务组件 → 插件内组合 → 公共组合 → 基础组件。可跳层直接使用基础库，不为层级新增转发。入口注入控制器与服务，控制器 → 纯模型/契约；视图仅接数据与回调。公共层不得反向引用插件、Host、预览；插件不得横向深引另一插件的 `src/lib`，跨插件动作用现有服务或插槽。同一插件多位置复用先留域内，跨插件有两个真实消费者后才上提无业务依赖的部分。生产禁止引入离线预览，预览只接纯展示和合成数据。测试解析真实模块路径、别名、再导出和动态导入，检查越层、反向引用和运行时循环；类型依赖另列，无法解析须复审。

**逐面板强制门禁（P0 待实现，以下为拟定接口）**

- 增加 `npm run test:panel-reuse -- --panel <id>` 做本地单页检查；无参数全量，接入现有本地测试和合并必过检查。变更公共库时沿反向依赖检查全部消费者，不能只测提交人选中的页面。注册清单与扫描入口双向核对，漏登、零扫描、未知来源、过期例外、非法依赖均失败并返回非零退出码。
- **两项分别过线**：① 标准控件复用率按 0.2；② 可复用业务组合覆盖率＝使用指定现有组合的适用位置数 / 经评审具备相同语义与行为的位置数。按能力登记原实现、契约、真实消费者与例外；如主区和右栏均需同一阅读器，复制一份只能算 1/2。组合内部控件单独在所属组件验收，不给每个页面重复加分。重复逻辑和 CSS 另报候选并审查，不用重复行数冒充复用率。
- **新增面板、已迁移块及存量新增点两项均须 100%**，分母为零须说明原因、记 N/A，仍跑结构和行为测试。旧面板也必须跑，逐 ID、位置、能力冻结未迁移点清单，不得新增或换点抵消；触达的迁移块清零，整页达标才撤基线。例外需独立评审，禁止自动刷新基线。生产与预览分榜，不得平均抵消。
- 每次输出 `面板 ID / 位置 / 能力 / 已复用数 / 适用数 / 例外和待判 / 相对基线变化 / 文件:行 / 应替换组件 / 结论`。示例（非实测）：右栏操作 9/10、组合 2/2，仍失败，指向第 10 个自绘按钮。补反例：新增未登记页、复制旧组件改名、文件挪动逃逸、公共层回引插件、仅一栏通过。统计通过不替代行为测试。

## 0. 让同一个控件只有一份实现

### 0.1 问题与数据

有库，但接入规则不一致。`shared/workbench-ui/client/ui.tsx` 已有通用基础控件；`brand/src/client/design-kit` 又提供 `KitButton`；创作区 `restored/shared/controls.tsx` 独立实现顶栏按钮和下拉；不少页面还直接写原生控件并重新定义整套状态色。`ui-v3-design-contract.test.mjs` 主要保护记忆和知识库，不能保证别的面板遵循同一契约。旧的“各区优先用自己的层”只解决了部分重复，没有把基础交互和主题绑定到同一实现。

**可重复的统计口径**：在 `plugins/workbench-{brand,sidebar,memory,knowledge,views}/src/client` 递归扫描 `.ts/.tsx`，不扫生成包、官方代码、第三方、共享库源码及 `src/features`。用 TypeScript `createSourceFile` 遍历 JSX 开始和自闭合节点，原生列依次为 button/input/textarea/select；调用列按 import 来源解析本地别名，统计直接通过 `workbench-ui/client/ui` 导入的 Button、IconButton、Pressable、Input、TextArea、SearchField、Select 的 JSX 使用点。弹框候选是直接调用 confirm/alert/prompt 及 window 同名方法，需二次确认绑定。源码位置不是运行时实例数，不含动态创建、嵌套展开、透传和间接复用；此表**不能直接当复用率或违规数**。

| 区域 | TS/TSX | 原生四类使用点 | 直接用上述通用控件 | 弹框候选 | 首要问题 |
|---|---:|---|---:|---:|---|
| 创作区 studios（含共用实现和部门页） | 156 | 466/84/58/8 | 0 | 51 | 已用 RestoredSelect / RestoredTopbarButton 58 处、工坊组合控件五类 74 处；底层仍分裂，不能把 0 解释成没有复用。 |
| 总控台 stage3 | 106 | 138/17/8/1 | 14 | 0 | 还并用 KitButton 16 处。区分标准动作与画布节点。 |
| 品牌内侧栏 / 独立侧栏插件 | 31 / 16 | 34/0/0/1；27/1/0/0 | 0 / 4 | 0 | 导航、行操作、拖拽和菜单的交互语义不同。 |
| 品牌 providers / chat | 9 / 13 | 13/0/0/0；22/0/0/0 | 0 / 0 | 0 | 只处理自有设置和壳层动作，不能碰官方聊天。 |
| 品牌 design-kit / 其他 | 4 / 40 | 1/0/0/0；8/1/0/1 | 0 / 0 | 0 | 前者含控件自身；后者含壳层等，需按用途分派。 |
| 记忆 / 知识库 | 12 / 25 | 各 0/0/0/0 | 74 / 164 | 1 / 6 | 基础控件复用较好，入口文件反而过大；优先拆逻辑而非换皮。 |
| views 预览插件入口 | 5 | 1/0/0/0 | 0 | 0 | 仅离线预览宿主，不并到生产入口。 |
| 合计 | 417 | 710/103/66/11 | 256 | 58 | 另有 39 个 CSS 文件，19 个 TS/TSX 超 1,000 行（含模型），不是要求合并 CSS 为一个巨型文件。 |

### 0.2 复用率怎么验收，不靠主观印象

1. **先确定分母。** 在已有 UI 合同测试旁用现有 TypeScript AST 识别组件来源、别名、命名空间和再导出，按文件+组件+用途分类。把基础库内部实现、专用领域交互、浏览器能力和官方 UI 分列；循环算一个静态调用点；重复包装只记最外层业务调用一次。未识别项单列待判，不许默认为合格。只对同一批已分类面板比较前后；无可复用对象记 N/A。
2. **指标**＝已使用指定公共实现的标准交互点 ÷ 所有可由该公共实现承担的标准交互点。分按钮、表单、弹层、反馈与页面组合分别报告分子/分母，不用 import 次数充数。仅换名字、转发到另一份原生实现、复制样式或 `Pressable` 包一层自绘标准按钮均不计。先验证真实复用再给适配器计分。已有历史问题按文件冻结上限并逐次下调，不能给整个目录豁免。
3. **目标**：新增或已迁移业务块中可复用控件 100% 走公共实现；全仓存量先测净基线，再按批次清零。新增自造基础控件、同步阻塞弹框、标准控件私有皮肤、重复样式注入为 0。例外必须留下定位、负责人、理由、替代条件和测试；文件上传、原生复杂输入、内联命中句、画布拖动、3D 与提词器按行为审查。例外增长需复审，不以删除控件、改写为 createElement 或排除文件过关。
4. **验证门槛**：在 `tests/local/rework/ui-v3-design-contract.test.mjs` 现有守卫上扩展，不用跨行正则误判 JSX。正反例至少含别名导入、局部同名 Button、直接原生、假包装、允许的文件选择器和错误的重复注入。同步检查 CSS 中覆盖共享控件的选择器、同语义硬编码色、无作用域和 `!important`；先报告再对已迁移范围阻断。脚本本身属于 P0 待实现项，当前并无全局硬门槛。

### 0.3 接入方案：基础控件统一，业务流程不强行统一

| 现有差异 | 迁移方式 | 不能丢的行为 |
|---|---|---|
| 通用 Button、品牌 KitButton、RestoredTopbarButton、原生按钮各有样式 | 以 `workbench-ui` 为基础。现有包装器先保留参数，将普通变体委托给 Button / IconButton；特殊 glass、xs、action 等逐一比对，不胡乱映射。仅一处使用的装饰留在布局层。迁完最后一个消费者再删旧实现和 CSS。 | type、ref、焦点、图标名称、loading/disabled、键盘、按钮旁菜单、原 data 钩子和点击冒泡。 |
| Select 与 RestoredSelect 行为重叠 | 核查 `topbar→toolbar`、`field→field`、`inline`、空值、disabled option、title、ariaLabel 与浮层位置；先用契约测试比对。能兼容的用薄适配，不能兼容先下沉键盘导航/选项定位纯函数，差异明确前不删。 | 键盘跳过禁用项、Esc 关闭及还焦、滚动容器不裁切、表单描述和读屏。不把多选改成单选。 |
| 每页各自定义颜色、按钮间隔、阴影和错误提示 | 沿用 `tokens.css` 的语义值，将 `--restored-*`、品牌样式映射限定在各自根作用域；不用全局重置。普通高 36、紧凑至少 30、组内间距 8、组间 16、字段 12，父布局负责折行。先迁控件，再删同范围元素选择器和硬编码色，避免旧 CSS 再覆盖新控件。 | 资料页保留 64px 页头、创作页保留紧凑页头；品牌图、作品画布色不等于界面色；亮暗及高对比状态要可读。 |
| 原生 confirm、局部弹层、重复定时 Toast | 只保留一份确认状态；由页面控制器记录待执行动作与目标版本，ConfirmDialog 确认后重新校验，取消清空；反馈走 StudioToastStack 或现有宿主通知。 | 不能把异步确认当同步布尔值；取消零写入；切换项目或版本后旧确认无效；关闭回到触发点，监听与计时器可释放。 |
| 巨型入口、业务函数和 JSX 交织 | 入口只组合；纯规则与配置无 React/DOM；读写、冲突、取消由现有控制器/Hook 持有；展示只接 props。先把一种用户动作从输入到结果测通，再移动一块，不复制一份并行可写状态。 | 旧稿、自动保存、确认、历史、官方插件授权和任务回执语义不变。禁拆成任意编号文件、万能表单引擎或只转发的 Hook 链。 |

### 0.4 第一批试点：合规审核，不改变审核结论

范围 `plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/`。当前 12 个文件，约 498 行 TS/TSX + 255 行 CSS；31 个按钮、8 个 input、3 个 textarea、2 个 select、7 处 confirm。问题不在文件数量，主要在规则表达、UI 重复和副作用混杂。按以下顺序做小提交，不和规则更新混做。

1. **锁定行为**：合成样稿覆盖无命中、健康类开关、平台差异、相同句出现两次、15,000 字边界、过滤后批量替换、撤销、切平台再返回、重新检查、导出和转 AI。记录原文、命中范围/原因/建议、逐平台草稿和导出文本。不得把本地初筛变成模型调用。
2. **规则可读性**：`lexicon.ts`、`rules.ts`、`model.ts` 先格式化和补命名，不改正则内容、匹配顺序和范围。把 `lexicon[n]`、`r[4]` 等位置依赖替换为具名规则和字段，引入稳定规则标识，配置集中于领域内；先给旧结构写等价转换测试，不同时维护两套词库。不把业务规则做成页面可执行脚本。
3. **职责**：`review-engine.ts` 保留纯检查、对比、结果投影；报告构造为纯文本函数，下载 Blob、文件名、URL 释放交现有文件工具，若工具不兼容先留本地小适配。`RevisionPanel.tsx` 抽取替换、撤销、未采纳编辑映射为纯操作；重点验证同句重复时不把第二句的编辑移给第一句。仅在对照测试说明问题后独立修复，不混入格式化。
4. **交互**：`ReviewEditor`、`ReviewSettings`、`RiskReport`、`RevisionPanel`、`index` 按文件替换标准操作。7 个确认意图逐个测取消和确认：导入覆盖、清空、套用示例、重建各平台、删除句子、批量替换、放弃手改。保留文件选择器、风险句正文语义和平台独立草稿；自绘 Toast、步骤条、表单与编辑区先查通用/工坊层是否适配。
5. **样式**：`review.css` 先消除通用元素选择器对库控件的覆盖，再将固定灰/橙色替换为主题值，保留风险标注与正文布局。`DepartmentSkillStudio.tsx` 只负责部门入口、原有 AI 复核与历史交接，禁止新增对话、发送或第二条写入链。验收中“检查/改稿/下载”不得自动发 AI，明确转交才允许走原通道。

### 0.5 分批派工与退出条件

路径简写：`R` 为 `plugins/workbench-brand/src/client/studios/restored`，`B` 为 `plugins/workbench-brand/src/client`，`P` 为 `plugins/workbench-<对应插件>/src/client`。每一行是上限，不是整目录编辑权限；分派前写出唯一负责人、精确文件及专属测试、按页复用基线和例外。公共文件由负责人独写，其他人只提接口需求。

| 顺序 / 负责人 | 优先核对的范围 | 要交付的结果与退出条件 |
|---|---|---|
| P0 主 AI + 公共库负责人 | `shared/workbench-ui/client/`、现有设计合同测试；品牌 `design-kit` 与 `R/shared/controls.tsx` 先只读 | 交付可重复扫描、接口映射、两处真实样例和正反测试；独立挂载/并列/卸载样式只留一份。先用真实按钮和下拉验证两种密度可兼容，不先造组件全集。 |
| P1 合规负责人 + 工坊负责人 | 前者只改 0.4 的合规目录；后者独写 `R/shared/controls.tsx`、`studio-ui.tsx` 和所需作用域 CSS；L 接入口 | 先完成合规试点与一个工坊操作条，核对确认、键盘、原状态和导出。未过对照测试不批量推广。商务提案先盘点，不按合规的规则去改。 |
| P2a 创作按页面独写 | `R/product-hub.tsx` 约 3262 行、`persona.tsx` 2122、`xiaohongshu.tsx` 2125、`wechat-article.tsx` 1507、`moments.tsx`、`script-lab.tsx` 2053 及各自子目录 | 产品先拆录入/分析/确认，人设拆档案/编辑/采用，社交拆素材/编辑/预览，脚本拆普通操作与提词器。保留每页历史、生成与引用边界，禁止恢复已删旧问卷或模式。脚本区域 70 个原生按钮优先分类。 |
| P2b 视觉与余下工坊 | `R/visual-studios.tsx` 约 2086 行由一人独写；`visual/`、`visual-chat/`、`extension`、`titles`、`voice`、`digital-human`、`copy-studio` 各分派独立文件 | 与[制图任务](visual-v2/制图工作区融合改造计划.md)共用派工表，不另开第二套视觉壳；先抽动作和表单，不替换画布、图片核验或录制能力。素材、口播、数字人先替换标准确认再拆领域行为。 |
| P2c 资料插件分别独写 | 知识库 `P/index.tsx` 约 4471 行与记忆 `P/index.tsx` 4020 行 | 不重做基础控件。分别拆项目大厅/详情/目录/阅读与自动设置/审核/检索，保留各自生命周期、旧模式、权限及真实存储。拆完一个视图就移除旧渲染分支。 |
| P3 总控台、设置和侧栏分区 | `B/stage3`、`B/providers`、`B/sidebar`、`P`（sidebar）、`B/chat` 只动自有壳 | 总控台先迁普通弹层、工具行和任务筛选；侧栏分离导航/业务面板，保留拖动及快捷键；模型设置不改凭据通道。画布/3D/官方对话不因统计目标重写。最后清除无消费者的旧类与适配器。 |

**可读性与合并检查**：新增入口目标 ≤300 行、单模块原则 ≤500 行；存量超 1000 行只允许减量或有界修复，新增业务先抽出对应职责。禁止把多层分支和整行 JSX 压成一行过指标。抽查 >160 字符的逻辑行，词条、URL、正则单独评审。禁止无意义文件拆分、全仓格式化、双写、组件库内业务判断和页面自带通用弹窗。先查 `git diff` 与真实消费者；未被使用的新公共组件不合入。

**每批交接**：变更文件与负责人｜旧实现→复用符号｜分子/分母和例外｜移除的重复 CSS/依赖｜对外 API 兼容｜测试与失败项｜回退方式。集成阶段执行 `npm run typecheck`、`node --test tests/local/rework/ui-v3-design-contract.test.mjs tests/local/rework/knowledge-reader-split.test.mjs` 和各批纯逻辑/SSR 测试，再 `npm run build`；核对变更前已有失败，不削弱测试。浏览器回归按用户要求暂停，视觉、焦点、窄屏和深色实际表现保留待验；没有证据不得写成已通过。一次只回退本批接线，不能清空数据或回滚他人提交。

> 当前开发规范已把本文的长期约束固化到 [开发指南 4.8](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制) 与 [UI 规范第 7 节](UI-DESIGN-SPEC.md#7-可维护性结构规范)。后续新增页面、设置分区、插件与业务模块必须按该规范开发，不再把新逻辑继续堆进旧的巨石入口。

## 1. 审计范围与结论

下文 `S/` 指 `plugins/workbench-brand/src/client/studios/`，`R/` 指 `S/restored/`，`T/` 指 `tests/local/rework/`。统计和行号采用首次扫描快照。交付复核时 `persona.tsx` 已从 5,891 行变为 5,877 行，主组件起点从 2699 移至 2696，说明工作树仍在变化。执行前按符号重新定位，勿按行号直接剪切。

按 [pages.ts](../plugins/workbench-brand/src/client/studios/pages.ts#L192) 注册表和 [StudioHost.tsx](../plugins/workbench-brand/src/client/studios/StudioHost.tsx#L183) 实际分支核对：17 个注册 ID，16 个可见入口，由 12 个主要 TSX 文件承载，共 **31,872 行**。11 个文件超过 1,000 行，8 个超过 2,000 行。`position` 旧链接转产品中心，不算独立页面；四个视觉页、两个脚本页分别共用文件。未把 `S/pages/` 同名实现、离线 `src/features/`、公共模块、构建产物重复计入。

- **巨石问题成立，但性质不同。** 人设是单页兼管草稿、候选、存档和记忆；视觉是四页合册；图文两页则有相同交互各做一遍。三类应分别按业务流程、路由、重复交互来拆。
- **已有公共层，接入不一致。** 表格已有四个调用页文件；复制工具也已存在。最划算的工作是统一使用与测试，而不是另建 `BaseTable`、`BaseModal`。
- **配置、示例与真实数据要分开。** 查到了内联选项、列、教程和示例，不据此认定正式结果造假。多数样式已独立为 CSS；风险在于超长样式表、跨页引用和注入顺序。

### 逐页分工表

文件均相对 `R/`。行数为 `wc -l`，S/E 为 TypeScript AST 中直接调用 `useState` / `useEffect` 的次数，含文件内子组件，不含自定义 Hook 内部。它们仅用于定位，不能当成缺陷数量。优先级按改动影响和复用收益，不按长度硬排。

| 批次 | 可见页面 | 文件 | 行数 | S/E | 证据 → 第一刀 | 必守回归点 |
|---|---|---|---:|---:|---|---|
| A | 建立人设 | `persona.tsx` | 5891 | 65/6 | 179 起字段、877 种子卡、2699 主组件、3875 存档、4041 提案 → 见第 3 节 | 旧草稿、显式采用、失败重试 |
| B | 短视频创作、直播脚本 | `script-lab.tsx` | 4321 | 43/14 | 67–324 双套预设、1446 公用表单、2791 提词器、3016/3770 两入口 → 共享表单，分离两个会话 | 镜头排序、直播分页、退出提词器清理计时器 |
| B | 产品细节图、模板海报、海报复刻、电商详情页 | `visual-studios.tsx` | 3121 | 17/2 | 1317 引用编辑、1446 输出、1669 外壳；1752/2077/2443/2759 四入口 → 留一套外壳，每次迁一个入口 | 无图禁止复刻、逐屏状态、附件回执 |
| B | 产品中心 | `product-hub.tsx` | 2974 | 17/2 | 174–186 阶段、章节、提示词，2670 列，2874 弹窗 → 分开分析流程、表格与归档 | 旧 position 链接、三阶段顺序、选中产品不串 |
| B | 采集与素材 | `extension.tsx` | 2561 | 30/3 | 247–353 平台筛选、387 教程、586 BrowserMock、717 主组件 → 先拆平台配置与教程 | 切平台清理无效条件、取消引用、教程不进结果 |
| A | 公众号快捷创作 | `wechat-article.tsx` | 2512 | 9/4 | 227–265 风格/模板、824/893 候选与提纲 → 和小红书配对提取 | 保留长文分节、排版和改写对照 |
| A | 小红书快捷创作 | `xiaohongshu.tsx` | 2479 | 13/3 | 212–234 约束、785/854 候选与提纲、1754 列 → 共用候选交互，保留平台限制 | 标签数量、标题长度、候选过期提示 |
| A | 朋友圈快捷创作 | `moments.tsx` | 2351 | 28/4 | 212 复制、417 周历、501 表单、584 内容卡 → 先统一复制，再拆周历与计划 | 跨周编辑、删除、恢复、复制失败 |
| A | 爆款标题 | `titles.tsx` | 1677 | 23/4 | 50–143 平台/示例/语气、218 复制、1643 放大弹窗 → 复制试点与配置分离 | 单条改写、历史继续、焦点返回 |
| C | 数字人 | `digital-human.tsx` | 1664 | 13/2 | 79 图标、179 分段上限、259 页面 → 拆分段规则与编辑器 | 段数边界、无授权不渲染 |
| C | 配音工坊 | `voice.tsx` | 1347 | 17/2 | 42–57 参数/预设/示例、92 图标 → 分离音色配置与稿件 | 默认值与极值、无能力不假报试听 |
| C | 爆款文案 | `copy-studio.tsx` | 974 | 16/2 | 43–65 平台/风格/目标/别名、932 复制 → 先对照标题别名和复制语义 | 标题正文分离、保留换行、复制失败 |

**相邻热点，另开任务，不并入创作页改造。** 以下是规模和声明初筛，不代表已完成业务链路审计。路径前缀为 `plugins/workbench-`。

| 模块 | 文件与行数 | 建议单独核查 |
|---|---|---|
| 记忆 | `memory/src/client/index.tsx` 4772 | 3896 起多种详情、4282 起活动视图与 4449 输入开关；先拆只读详情，不改 MyBrain 写入 |
| 知识库 | `knowledge/src/client/index.tsx` 4066，`onboarding.tsx` 1918，`panel.tsx` 1582 | 前者有阅读器、树、编辑器、侧栏；先确认挂载与共享状态，再拆只读阅读器和引导步骤 |
| 总控台 | `brand/src/client/stage3/Stage3Home.tsx` 1951 | 253 起主组件；核查视图状态和订阅清理，不动官方输入框 |
| 侧栏 | `sidebar/src/client/SidebarRoot.tsx` 1146 | 155 起容器；按导航、折叠与宿主事件审查，不把业务流程塞进侧栏 |
| 其他业务 | `brand/src/client/studios/restored/DepartmentSkillStudio.tsx` 422 | 55 已有 PANEL_CONFIGS，183/223/229 有复制调用；检查缺少剪贴板时是否误报成功，不按巨石重写 |

## 2. 哪些要共用，哪些要分开

| 现有实现与证据 | 实施决定 | 不要做 |
|---|---|---|
| [clipboard.ts:36](../plugins/workbench-brand/src/client/studios/clipboard.ts#L36) 已支持降级及结构化结果；`titles:218` 和 `moments:212` 有相同 trim、写入、临时 textarea 逻辑 | 两页先调用 `copyTextToClipboard(text.trim())`，取 `.ok`，提示留本页。再评估 `script-lab:2994`、`visual-studios:1312`、人设 Markdown 等 | 不能直接用结果对象作布尔值；不能给所有稿件统一 trim，或无意新增降级行为 |
| [studio-ui.tsx:35](../plugins/workbench-brand/src/client/studios/restored/shared/studio-ui.tsx#L35) 已有泛型表格、字段、操作栏、关闭按钮、分区、步骤 | `moments:2014` 已传 `planColumns`；产品、脚本、小红书的 `columns={[...]}` 改为各业务 `buildColumns(handlers)`，静态列直接常量。保留 rowKey、行选中与操作按钮事件隔离 | 不为四种不同数据造统一行模型；人设只有表格导入，不计为渲染 |
| `R/shared/controls.tsx`、`StudioToast.tsx:110` 已有选择器和弹窗层；人设、产品已使用弹窗层 | 比对标题放大、公众号弹窗的 Esc、遮罩、焦点恢复和滚动锁；语义一致才接入 | 全屏提词器有计时和快捷键，不当成普通确认弹窗 |
| [公众号:824](../plugins/workbench-brand/src/client/studios/restored/wechat-article.tsx#L824) 和 [小红书:785](../plugins/workbench-brand/src/client/studios/restored/xiaohongshu.tsx#L785) 都处理 0 条隐藏、上限 3、过期、增删改与采用，但 DOM 不同 | 先共用候选判断与提示，再按需要抽受控 `AngleCandidates`，输入 candidates/stale/limit，输出 onEdit/onAdd/onRemove/onAdopt。平台负责写回。提纲单独比对 | 不合并两个页面的草稿、平台校验、模板或生成流程；如需大量平台分支，保留两套外观 |
| `R/shared/history.tsx:32/52/109/338` 已有交付定位、键、历史 Hook 和视图 | 业务 Hook 只适配草稿、采用、恢复与冲突；沿用存储和定位 | 不加 localStorage、第二历史库、通用自动保存定时器 |
| `R/shared/restored.css` 1536 行；人设 CSS 2673、素材 2734、脚本 2273；产品、文案、部门页引用 `visual-studios.css`，产品还引用 `position.css` | 先列选择器消费者，再按组件移出共用规则；保留 CSS 文本拼接顺序、作用域、`injectStyle` 和 `--slr-*` 令牌 | 不因定位下线删除其 CSS；不在拆组件时顺手换主题或布局 |

### 配置的归属规则

1. **业务选项**：行业、角色、平台、枚举别名、模板按业务放 `options.ts` / `templates.ts`，使用只读类型与稳定 ID，展示名与持久化值分离。新增选项只改一处定义及测试；旧值能读，未知值按原策略回退。跨端已有 `shared/studio-domains/` 校验时以其为准，不另建枚举副本。
2. **示例与真实数据**：`PERSONA_SEED_CARDS`、`EXAMPLE_DRAFT`、`DEMO_MANUSCRIPT`、教程插画独立放 `examples.ts` 或教程组件。保留原展示与主动选用行为；不能把示例当真实历史、采集结果或 AI 回执。测试 mock 留在测试目录。
3. **列和文案**：含 JSX 的列放业务 `columns.tsx`，不要序列化回调。跨页一致的提示放对应公共组件；业务术语、长教程和提示词单独管理。一次性按钮文字可以留在 JSX。`pages.ts:44` 的“仅内存保存”和人设文件头说明与实际能力需核对，区分默认草稿和手动归档/提案；另开文案任务，先查宿主注入再改承诺。
4. **运行环境**：抽成 TS 常量只能实现集中维护，不能免构建换环境。确有多业务差异才由已有宿主上下文提供经过校验的覆盖项，明确默认值、未知 ID 与缺失配置行为。能力、权限、执行、存储、空间来自现有宿主，不让配置开启权限或替换服务。首轮不加远程配置中心。

## 3. 人设试点：逐步缩小修改范围

入口 [persona.tsx](../plugins/workbench-brand/src/client/studios/restored/persona.tsx#L2699) 保留原路径、命名导出、props、`aiAssistant` 和挂载行为。新建同级 `persona/`，使用明确子路径导入。下面是建议落点，按次序独立验收，不要求一次建齐。

| 任务 | 从原文件迁出 | 落点与完成标准 |
|---|---|---|
| P1 只移静态定义 | 179–296 模块、步骤和选项；394 示例；851 起种子卡与工厂 | `persona/options.ts`、`examples.ts`、必要的 `types.ts`。默认草稿工厂不引用 React；验证字段顺序、ID、初值、示例内容相同，两个草稿互不共享可变对象 |
| P2 纯逻辑 | 665–850 归一化、1191 起进度与摘要、1266 候选解析、1340 存档 Markdown、1392 起提案构造 | `draft.ts`、`candidates.ts`、`archive.ts`、`proposal.ts`；按依赖拆小批。用同一组合成旧草稿、超长输入、缺字段、非法回执做迁移前后对照，不改变截断或校验 |
| P3 展示 | 1847 卡片、1906 预览、1999 目录、2144 选择页、2355 主档案；5336/5431 起弹窗 | `components/` 按视图拆。只传所需值与事件，选择、取消、输入焦点和滚动位置不变；不要把整个 context 和几十个 setter 打包转交 |
| P4 草稿与候选 | 2796 历史、2938/2967 保存、3689 采用及其关联回调 | `usePersonaDraft` 和 `usePersonaCandidates` 分批。保留唯一草稿快照与保存队列、恢复时序、卸载清理；候选未采用不覆盖编辑内容，采用一次只产生原有版本 |
| P5 最后拆写入 | 3875 知识库存档；4016–4045 提案签名、请求 ID、幂等键与回执校验 | `usePersonaArchive`、`usePersonaProposal` 分两个任务。保持显式触发，复用现有客户端。同一失败请求重试保留原键，内容变化重新生成；无有效回执不显示成功，提案不等于正式记忆 |

依赖方向：入口组合视图与业务 Hook；Hook 调用纯函数及既有客户端；纯函数不依赖 React、DOM 或宿主；公共层不反向导入人设。**不要把 3,000 行搬成一个 `usePersona.ts`。** 每步删除旧实现，保持唯一数据源；不通过双写做迁移。

## 4. 给多位 AI 的派工顺序

| 任务包 | 认领范围 | 依赖与交付 |
|---|---|---|
| 0 基线（集成人） | 工作树、测试、公共文件所有权 | 先记录当前未提交与未跟踪文件，尤其 `R/shared/studio-ui.tsx`。确认执行者拿到同一份快照；只从旧提交开工可能丢组件。记录已有失败，不重置他人改动 |
| A1 复制试点 | 标题、朋友圈与对应测试 | 0 后；优先只改调用方，验证空白、拒绝、降级、完全失败四种情况 |
| A2 人设 | `R/persona.tsx` 与新 `R/persona/` | 0 后；先交 P1，再逐项 P2–P5。同一时刻只让一位 AI 写入口 |
| A3 图文 | 公众号、小红书、建议新建 `R/shared/editorial/` | 0 后；两页同一人负责，先交切入点，不同时改提纲和全局样式 |
| B1–B4 独立业务 | 脚本、视觉、产品、素材各一包 | A 试点通过后，按第 1 节拆。共享 CSS 只由集成人改；视觉与产品不可同时迁同一批样式 |
| C 收尾 | 配音、数字人、文案、部门页复制核查 | 按真实复用需求接入；相邻插件另立基线、单独验收 |

A1/A2/A3 可并行，前提是写入路径不重叠。公共 UI、共享样式、入口注册、已有聚合测试、构建产物由集成人单写；各执行者可新增专属测试。发现需要改共享契约先列消费者与兼容方案，等集成人确认。每个小任务独立评审；失败只回退本任务变更，不覆盖工作树。未经授权不提交、推送或发布。

## 5. 验收与防回退

**先保护行为，再移动代码。** [restored-studios.test.mjs](../tests/local/rework/restored-studios.test.mjs#L62) 的 66、242、317、331、341 行会读取固定源文件、导出或控件字符串。只改成 re-export 也可能失败。保留入口函数；控件移入子模块时，先补真实渲染或交互断言，再将源码检查准确指向新归属。禁止删断言、用注释凑关键字或扫描全仓让无关页面代过。

在仓库根按任务选择测试，改前改后同命令对照：

```sh
npm run typecheck
node --test tests/local/rework/restored-studios.test.mjs tests/local/rework/studios.test.mjs
# 人设、产品
node --test tests/local/rework/studio-strategy-domain.test.mjs tests/local/rework/studio-storage.test.mjs tests/local/rework/studio-knowledge.test.mjs
# 图文、朋友圈、标题
node --test tests/local/rework/studio-editorial-domain.test.mjs tests/local/rework/studio-social-domain.test.mjs tests/local/rework/studio-restored-browser.test.mjs
# 脚本、视觉
node --test tests/local/rework/studio-scripts-domain.test.mjs tests/local/rework/studio-visual-domain.test.mjs
# 集成阶段
npm run test:local
npm run build
```

- 现有测试不是全覆盖。标题浏览器用例使用合成宿主，不证明人设写入或真实模型可用。为 P4/P5 增加延迟返回、重复点击、失败重试、切换空间/项目后旧响应不污染新页面的测试。记录通过、失败、跳过及未测。
- 改静态包后按项目规范构建、重启目标 Host 并刷新验证。使用临时 HOME 和合成数据，检查明暗主题、窄屏、键盘操作、关闭后焦点、空态和错误态。核对 16 个导航入口与旧定位链接、历史恢复、交付跳转。不得读取个人资料或真实凭据。
- 保持 `pageId + spaceId + projectId` 挂载隔离、原历史键、动作 ID、官方对话与唯一输入框。图片核验官方附件回执；不直连模型、不模拟成功、不修改 Runtime、预设包或离线预览。记忆/知识库任务先读各自 README。
- 评审时问三个问题：新增行业是否只改配置和测试？修复制降级是否只改一处工具？改提案重试是否不必碰卡片 JSX？若仍需跨多页同步修改，说明拆分未达到目的。建议新增单文件超过 500 行时说明职责，超过 1,000 行时评审拆分点；不机械卡行数，不追溯阻塞存量。

### 可直接复制给执行 AI

> 阅读 AGENTS.md、docs/DEVELOPER-GUIDE.md、docs/UI-DESIGN-SPEC.md 和 docs/STUDIO-MAINTAINABILITY-PLAN.md。只执行任务包【填写编号，例如 A2-P1】，不顺带改功能、样式、接口或其他页面。先核对当前工作树、实际入口、调用者、已有公共实现和源码断言，报告将写入的文件与基线失败；遇到并发改动先协调。先补行为保护，再做最小迁移，保留入口与数据兼容。按第 5 节运行相关检查。交付变更清单、删除了哪些重复实现、行为对照、测试结果与未测项、回退范围及下一步。不要自行提交、推送或发布。

## 6. 全量扩展治理：本轮执行记录

### 6.1 第一批（A/B/C）

| 任务 | 状态 | 结果 |
|---|---|---|
| A1 复制试点 | 已完成 | `titles.tsx`、`moments.tsx` 删除页内重复 `copyText`，改用 `clipboard.ts` 的 `copyTextToClipboard(trimmed).ok`；新增 Chromium 复制行为测试覆盖空白、成功、拒绝后降级与失败 |
| A2 人设 | 已完成第一批 | `persona/` 新增 `types/options/examples/draft/candidates/archive/proposal`；入口 5,877→4,588 行，后续展示组件再拆至 3,197 行；纯逻辑差分验证 590 项一致 |
| A3 图文 | 已完成第一批 | `shared/editorial/angle-candidates.*` 共用候选规则与受控组件，保留公众号/小红书两套 DOM、文案、校验与草稿写回 |
| B1 脚本 | 已完成第一批 | `script-lab/` 拆出 `types/config/model/icons/teleprompter`；入口 4,321→3,294 行 |
| B2 视觉四页 | 已完成第一批 | `visual/` 拆出 config/model/ReferenceListEditor/OutputPane/shell；入口 3,121→2,044 行，保留四个导出入口与无图禁止复刻、逐屏、回执语义 |
| B3 产品中心 | 已完成第一批 | `product-hub/` 拆出 options/types/model/columns；入口 2,974→2,352 行；列渲染与行选中隔离 |
| B4 采集与素材 | 已完成第一批 | `extension/` 拆出 options/materials/requests/icons/tutorial；入口 2,561→1,887 行；平台切换与教程隔离不变 |
| C 其他创作页 | 已完成第一批 | `voice/model.ts`、`digital-human/model.ts`、`copy/model.ts` 分离配置/草稿纯逻辑；`DepartmentSkillStudio` 复制改用公共工具并按 `.ok` 反馈，修复剪贴板缺失时误报成功 |

### 6.2 全量扩展批次（D–J）

| 任务 | 状态 | 结果与新增模块 |
|---|---|---|
| D1 记忆前端 | 已完成第一批 | `workbench-memory/src/client/index.tsx` 4,772→3,391 行；`memory/` 拆出 labels/types/auto-model/filters/activity-model/primitives/auto-views/setup-view/activity-detail-views；保留 MyBrain 唯一写入与既有路由 |
| D2 知识库前端 | 已完成第一批 | `workbench-knowledge/src/client/index.tsx` 4,066→3,687、`onboarding.tsx` 1,918→1,116、`panel.tsx` 1,583→16 行 facade；`knowledge/` 拆出模型、Markdown 链接、侧栏运行时、onboarding 步骤与会话面板；官方 Markdown 阅读器/右侧栏/权限边界不变 |
| D3 总控台 | 已完成 | `Stage3Home.tsx` 1,951→1,182 行；`stage3/home/` 拆出 config/model/navigation/styles/types 与 TopBar/ArchitecturePanel/ViewMenu/DemoBar/HomeFooter/DispatchDialog/Dialog 等受控视图及订阅清理 Hook；重画聊天未改，唯一官方输入框仍在 |
| D4 侧栏与设置编辑器 | 已完成 | `workbench-sidebar/SidebarRoot.tsx` 1,146→776 行，拆出 `sidebar/` 头部/顶栏/工作区/页脚与 layout/drag/search/config/hooks；`workbench-brand/sidebar/NavEditor.tsx` 799→37 行 facade，拆出 `nav-editor/` 受控区块、模型与图标；交付定位/收起行为保留 |
| E1 旧版创作页清理 | 已完成 | 确认 `StudioHost` 17 条路由全部渲染 restored 实现；删除 11 个无生产消费者的旧 `studios/pages/*` TSX 渲染器；保留共享 `*-model/*-store` 模块；旧测试迁移为对共享模型/restored 路由的等价覆盖 |
| E2 总控台子面板 | 已完成 | `studioBatchPanel` 904→390、`groupWork` 677→343、`boardCanvas` 666→372、`PanoramaCanvas` 615→247 行；新增 `stage3/batch/group/board/panorama/panels/` 纯模型与受控子组件 |
| E3 设置分区与侧栏业务面板 | 已完成 | `ProvidersSection` 476→358、`ExtensionsSettingsSection` 382→140、`AgentsPanel` 461→293、`ToolsPanel` 264→143、`ProjectsPanel` 195→129、`AboutFooterAction` 83→39 行；新增 `providers/panels/`、`sidebar/panels/` 只读模型/配置/视图 |
| F1 业务宿主源 | 已完成 | `workbench-business/src/studio-batch.js` 1,388→7 行 facade，拆 `batch/` contract/prompts/evidence/ledger/live/status/service；`studio-delivery.js` 614→6 行 facade，拆 `delivery/` contract/evidence/ledger/service；导出/路由/幂等/隔离契约保持 |
| F2 知识库宿主 | 已完成 | `workbench-knowledge/src/host.js` 4,911→191 行，拆 `server/` config/errors/util/root-policy/library/bridge/inspect/registry/routes/controller；47 个导出与所有 `/api/workbench-knowledge` 路由/鉴权/锁/raw 守卫保持 |
| F3 记忆宿主 | 已完成 | `workbench-memory/src/host.js` 1,281→300 行，拆 `server/` contract/http/http-adapter/settings-store/runtime/auto/native-bridge；MyBrain 唯一库、权限、自动召回与无假回执保持 |
| G1 创作页知识引用 | 已完成 | `studio-knowledge.ts`、`studio-knowledge-refs.ts`、`studio-knowledge-picker.tsx` 改为稳定 facade，拆 `studio-knowledge/` config/errors/transport/knowledge/memory 客户端、refs 模型与 picker Hook/受控视图；`studios.test.mjs` 仅新增新子目录到既有 bundle 输入白名单 |
| G2 图文提纲与配置 | 已完成 | `wechat-article.tsx` 2,456→1,857、`xiaohongshu.tsx` 2,423→1,866 行；`shared/editorial/outline.*` 共用提纲规则/受控面板，`wechat/` 与 `xiaohongshu/` 拆出 options/model/glyphs/render；平台限制与模板保持 |
| H1 共享控件库 | 已完成 | `shared/workbench-ui/client/ui.tsx` 1,292→406 行 facade，拆 `ui/` config/model/base/forms/layout/overlays/menu；`acquireSharedStyle` 单例、Select/Menu/Sheet 可访问性与全部导出保持 |
| H2 创作页共享层 | 已完成 | `restored/shared/restored.tsx` 642→421、`history.tsx` 794→36、`history-preview.ts` 198→10、`controls.tsx` 366→363 行；新增 `shared/shell/` 与 `shared/history/` 模型、Hook、受控视图；存储键/交付关联/窗口事件/导入导出保持 |
| J1 人设展示组件 | 已完成后续 | `persona.tsx` 4,588→3,197 行；新增 `persona/components/` 卡片/预览/目录/字段/引用/弹窗受控组件；主保存/存档/提案 Hook 与副作用顺序未改 |
| J2 脚本视图 | 已完成后续 | `script-lab.tsx` 3,294→1,823 行；新增 `script-lab/views/` 表单/结果/工作区/分页/提示等受控视图及本地状态 Hook；执行、保存、历史、提词器语义保持 |

本轮新增 24 个专项测试文件（共 290 个用例，全部通过），覆盖纯模型、SSR、受控回调与真实 Chromium 行为。开发规范已固化：见 [DEVELOPER-GUIDE.md 4.8](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制) 与 [UI-DESIGN-SPEC.md 第 7 节](UI-DESIGN-SPEC.md#7-可维护性结构规范)。

## 7. 本轮验证结果与剩余事项

### 7.1 已验证

```text
npm run typecheck                         PASS
npm run build                             PASS（brand/business/knowledge/memory/sidebar 产物均已重建）
24 个新增专项测试（290 用例）              290 pass / 0 fail / 0 skipped
npm run test:local（全量，932 用例）        901 pass / 26 fail / 5 skipped
host-auto-update.test.mjs（隔离复跑）       4 pass / 0 fail
```

- 构建产物：`plugins/workbench-brand/lib/client.js`、`plugins/workbench-sidebar/lib/client.js`、`plugins/workbench-knowledge/lib/{host,client}.js`、`plugins/workbench-memory/lib/{host,client}.js`、`plugins/workbench-business/index.js` 已由统一构建重新生成。
- 全量测试的 26 个失败在本轮开始前的同一命令基线上为 26 个；均在既有/并发工作树改动或本机官方依赖状态下存在。分类：控制面/插件策略浏览器用例 7 个、chat 契约与壳层契约 2 个、restored 浏览器旧断言 2 个（title 历史 `<article>` 数量、旧 xiaohongshu 文案正则）、workbench-app 插件清单/适配器 6 个、brand manifest/bundle marker/apply/cold-boot 4 个、business host 路由数 7 vs 8 1 个、stage3 bind-probe 预设枚举 1 个、island provenance hash 1 个、native-views 依赖导出不匹配 1 个；另有 `host-auto-update` 的 missing-root 用例在全量并发下偶发失败（隔离复跑 4/4 通过，属既有 watch/时序波动）。
- 未读取或写入个人数据根、凭据；未修改 `node_modules`、DSH Runtime、生成预设包或第三方扩展插件。本轮未重启当前运行中的 Host；刷新前需由集成/运行人按项目规范重启对应 Host。

### 7.2 仍可继续拆分的大文件（不阻塞本轮交付）

以下入口/模型虽然已从 4–5 千行降到较小体量，但仍超过 1,000 行，后续按同一规范继续：

| 文件 | 当前约行数 | 建议下一步 |
|---|---:|---|
| `plugins/workbench-knowledge/src/client/index.tsx` | 3,687 | 在迁移源码断言后拆阅读器/目录树/编辑器/侧栏视图；后端 `server/library.js` 1,552、`server/controller.js` 1,112 可拆 Skill 投影与 bootstrap job runner |
| `plugins/workbench-memory/src/client/index.tsx` | 3,391 | 拆 `MemoryPanel` 的工具栏/编辑器/提案/自动设置/旧 traces 与会话 store；同步迁移既有源码断言 |
| `plugins/workbench-brand/src/client/studios/restored/persona.tsx` | 3,197 | 继续拆首页/问卷/编辑区渲染块与 P4/P5 保存/采用/存档/提案 Hook；保留写入审批与幂等键语义 |
| `plugins/workbench-brand/src/client/studios/restored/product-hub.tsx` | 2,352 | 拆三阶段视图与归档/候选 Hook；`moments.tsx` 2,324 可拆周历/计划表单/内容卡；`visual-studios.tsx` 2,044 可继续拆四入口执行器（需先迁移固定源码 token 断言） |
| `plugins/workbench-brand/src/client/studios/restored/titles.tsx` | 1,650 | 配置/示例分离与视图拆分；按需接入共享剪贴板降级 |
| `plugins/workbench-brand/src/client/studios/restored/digital-human.tsx` / `voice.tsx` / `copy-studio.tsx` | 1,575 / 1,272 / 867 | 按现有纯模型边界继续拆编辑面板与执行 Hook |
| `plugins/workbench-knowledge/src/client/onboarding.tsx` | 1,116 | 继续迁出 `ChooseView`/`ConfirmView` 等步骤（先迁移对应源码断言） |
| `plugins/workbench-brand/src/client/stage3/Stage3Home.tsx` 及子模块 | 1,182 | 拆剩余首页/视图状态编排与执行回调，保持官方输入框唯一 |
| `shared/workbench-ui/client/ui.tsx` | 407（facade） | 已拆分；如要移除 facade 内 Select，先迁移 `ui-v3-design-contract` 的源码断言到真实归属 |

附：`shared/stage3-routing.ts`、`shared/stage3-contract.ts`、`shared/brain-contract.ts`、`shared/panel-contract.ts` 等大文件主要是共享契约/规则，不是页面组件；后续可单独按纯配置/校验拆分，不与 UI 改造混做。CSS 解耦与主题/窄屏真实浏览器视觉回归仍需在可重启 Host 的集成环境中完成。
