# 五页 UI 参考 · 共同底座接口（U0 冻结）

范围：U1 产品中心 `product-hub`、U2 产品细节图 `product-images`、U3 模板海报 `template-posters`、
U4 海报复刻 `poster-remake`、U5 电商详情页 `detail-page`（第二批 UI 参考，均不接真实业务）。

统一导入（Vite/TS 路径）：

```ts
import {
  // 样例数据
  demoProduct, missingMaterialsProduct, emptyProduct, demoProductList, productById,
  demoCognition, missingMaterialsCognition, cognitionByProduct,
  demoDocs, demoDocById, demoSellingPoints, demoInsights,
  posterCopies, posterCopyById, referencePoster, samplePosters, posterById, referencePosterAnalysis,
  detailHandoff, detailHandoffMissing, detailHandoffByProduct,
  detailCopyVersions, detailCopyById, detailScreens, sampleDetailPage, detailHistoryItems,
  // 选项 / 常量
  PHOTO_ANGLES, IMAGE_OUTPUT_KINDS, PRODUCT_HUB_STEPS,
  POSTER_KINDS, POSTER_SIZES, POSTER_THEMES, POSTER_THEME_BY_ID, POSTER_REMAKE_STEPS,
  DETAIL_STEPS, DETAIL_FRAMEWORKS, DETAIL_THEMES, DETAIL_THEME_BY_ID,
  DEMO_PRODUCT_ID, MISSING_MATERIALS_PRODUCT_ID, EMPTY_PRODUCT_ID, UI_REFERENCE_LABEL,
  // 图片
  demoSourcePhotos, demoSceneImages, demoOutputPreviews, demoPosterImages, demoDetailImages,
  demoImages, getDemoImage,
  // 预览动作 / 提示
  PREVIEW_ACTIONS, PREVIEW_ACTION_IDS, previewNotice, previewNoticeText, createPreviewNotice,
  unavailableNotice, previewFooterNote, previewActionLabel, isPreviewAction,
} from '@/local/ui-reference'
import type {
  ReferenceProduct, ReferenceMasterDoc, ReferencePoster, ReferencePosterCopy,
  ReferenceDetailPageSample, ReferenceDetailHandoffCard, ReferencePhotoAsset,
  ReferenceImage, UiPreviewNotice, PreviewAction, UiReferenceLocale,
} from '@/local/ui-reference'
```

纯数据/纯函数在 `src/local/ui-reference/{types,catalog,fixtures,assets,notices,index}.ts`，无 React、无 DOM、无网络、无存储；
`PageStubs.tsx` / `LocalReferenceLinks.tsx` 只属于本地壳，**不要**当作页面内容导入。

## 1. 共享只读样例（`fixtures.ts`）

| 导出 | 类型 | 说明 |
|---|---|---|
| `demoProduct` | `ReferenceProduct` | 虚构产品 **青柚气泡水**，`id: 'demo-product'`，状态 `ready`；含 3 条产品资料、10 个 `imageIds`、卖点/场景/语气。 |
| `missingMaterialsProduct` | `ReferenceProduct` | 缺资料产品，`id: 'missing-materials-product'`，`status: 'missing-materials'`，资料/图片为空。 |
| `emptyProduct` | `ReferenceProduct` | 空产品（`id: 'empty-product'`，`status: 'empty'`，空字段），仅用于空态。 |
| `demoProductList` | `readonly ReferenceProduct[]` | `[demoProduct, missingMaterialsProduct]`，可供产品切换；**空产品不在列表中**。 |
| `productById` | `Record<string, ReferenceProduct>` | 三个产品按 ID 取用。 |
| `demoCognition` | `ReferenceCognition` | 青柚气泡水已确认的基础认知（摘要/人群/定位/语气/关键词）。 |
| `missingMaterialsCognition` | `ReferenceCognition` | 缺资料产品的 `not-generated` 初始认知。 |
| `cognitionByProduct` | `Record<string, ReferenceCognition>` | 两个产品按 ID 取用。 |
| `demoDocs` | `readonly ReferenceMasterDoc[]` | 三份母文档，顺序：`product-master-doc` 产品母文档、`selling-point-card` 核心卖点卡、`user-insight-card` 用户洞察卡；均 `confirmed`。 |
| `demoDocById` | `Record<string, ReferenceMasterDoc>` | 按文档 ID 取用；**页内编辑请复制到自己的状态，不要改只读对象**。 |
| `demoSellingPoints` | `readonly ReferenceSellingPoint[]` | 3 个卖点（真实青柚汁 / 0 蔗糖 0 脂肪 / 细密气泡），含证据与场景。 |
| `demoInsights` | `readonly ReferenceInsight[]` | 3 条洞察（午后场景 / 通勤随身 / 低糖信任），含示例原话与机会点。 |
| `posterCopies` / `posterCopyById` | `ReferencePosterCopy` | 4 套文案草稿：`copy-scene`、`copy-selling`、`copy-ingredient`、`copy-reference`；`title` 含 `\n` 断行。 |
| `referencePoster` | `ReferencePoster` | 虚构参考海报（暖棕 3:4、`marketing-scene`、`status: 'reference'`、`previewImageId: 'poster-reference'`）。 |
| `samplePosters` | `readonly ReferencePoster[]` | 3 个预置成品样张，覆盖三种模板 × 3:4/9:16/1:1 × 暖棕/红白/翠绿（各行一项）。 |
| `posterById` | `Record<string, ReferencePoster>` | 参考 + 3 个成品样张。 |
| `referencePosterAnalysis` | `ReferencePosterAnalysis` | 参考海报拆解（状态 `ready`、色/版式/文字说明、6 条 `items`，部分 `editable`）。 |
| `detailHandoff` / `detailHandoffMissing` / `detailHandoffByProduct` | `ReferenceDetailHandoffCard` | 完整 / 缺资料（`materialsComplete: false`、`missingMaterials`、`confirmed: false`）的资料交接卡。 |
| `detailCopyVersions` / `detailCopyById` | `ReferenceDetailCopyVersion` | A 痛点直击 / B 场景代入 / C 成分实证三版；含标题、副标题、正文、卖点、CTA。 |
| `detailScreens` | `readonly ReferenceDetailScreen[]` | 五屏：首屏主视觉 / 痛点共鸣 / 卖点拆解 / 场景证明 / 规格与行动；`imageId` 指向共享本地图。 |
| `sampleDetailPage` | `ReferenceDetailPageSample` | 五步样例（`framework: 'scenario'`、`copyVersionId: 'B'`、`theme: 'red-white'`），`screens` 5 屏、`status: 'sample'`。 |
| `detailHistoryItems` | `readonly ReferenceDetailHistoryItem[]` | 3 条历史样张（红白场景版 / 暖棕痛点版 / 深蓝成分版），`previewImageId` 指向长图。 |

约定：

- 所有样例都是**虚构**内容，仅作展示；不写入任何真实产品档案/账号数据。
- 需要编辑产品、文档、认知、交接卡、文案时，复制进页面自己的 `useState`（例如
  `useState(() => demoDocs.map(doc => ({ ...doc, sections: doc.sections.map(s => ({ ...s, paragraphs: [...s.paragraphs] })) })))`）；
  **不要给共享导出对象赋值，也不要 `push/splice` 它们**。
- 只有共享样例不够表达某个页内状态时，才在页面自己目录补充局部只读数据，名称写清“示例/预览”，不要放回 `ui-reference`。
- `emptyProduct` 用于 U1 的无产品空态；需要切产品时用 `demoProductList`。

## 2. 选项常量（`catalog.ts`）

| 导出 | 内容 |
|---|---|
| `PHOTO_ANGLES` | 8 个角度选项：`front` 正面、`angle-45` 45°、`side` 侧面、`back` 背面、`top` 俯视、`detail` 细节、`package` 包装、`scene` 场景（带中文 `label` / `description`）。 |
| `IMAGE_OUTPUT_KINDS` | `white-background` 白底主图、`scene` 场景图、`selling-point-annotation` 卖点标注图。 |
| `POSTER_KINDS` | `marketing-scene` 营销场景、`marketing-selling-point` 营销卖点、`product-ingredient` 产品成分。 |
| `POSTER_SIZES` | `3:4`、`9:16`、`1:1`（含 `ratio`、说明）。 |
| `POSTER_THEMES` / `POSTER_THEME_BY_ID` | 三种主题 `warm-brown` 暖棕、`red-white` 红白、`emerald-green` 翠绿；每套 `background/surface/foreground/muted/accent/accentForeground/border`。 |
| `DETAIL_FRAMEWORKS` | `pain-point` 痛点直击、`scenario` 场景代入、`ingredient-proof` 成分实证。 |
| `DETAIL_THEMES` / `DETAIL_THEME_BY_ID` | `red-white` 红白、`warm-brown` 暖棕、`deep-blue` 深蓝（同套色板字段）。 |
| `POSTER_REMAKE_STEPS` | 参考海报 → 拆解要点 → 我的文案 → 质检生成（4 步，与 U4 对应）。 |
| `DETAIL_STEPS` | 资料交接卡 → 内容框架 → 选定文案 → 分屏线框 → 视觉导出（5 步，与 U5 对应）。 |
| `PRODUCT_HUB_STEPS` | 产品资料 → 基础认知 → 三份母文档（U1 三段）。 |
| `DEMO_PRODUCT_ID` / `MISSING_MATERIALS_PRODUCT_ID` / `EMPTY_PRODUCT_ID` | 固定 ID，页面间传选择时用。 |

海报尺寸严格按原页开放的三档，不自行新增；主题使用色板字段，不写死颜色。

## 3. 本地示例图片（`assets.ts`）

全部是 `data:image/svg+xml;charset=utf-8,...` 的本地矢量（没有外网热链、没有 `<script>`/事件/外链字体），
直接作为普通 `<img src={image.src} alt={image.alt} width={image.width} height={image.height} />` 使用：

| 导出 | 数量 | 内容 / ID |
|---|---|---|
| `demoSourcePhotos` | 8 | `photo-front`（主图 `isMain`）、`photo-angle-45`、`photo-side`、`photo-back`、`photo-top`、`photo-detail`、`photo-package`、`scene-ice`（`sceneLabel: '午后加冰'`）。`angle` 对应 `PHOTO_ANGLES`。 |
| `demoSceneImages` | 3 | `scene-ice`、`scene-commute`（通勤随身）、`scene-party`（朋友聚会）。`scene-ice` 与上表为同一对象。 |
| `demoOutputPreviews` | 3 | `output-white`（`outputKind: 'white-background'`）、`output-scene`（`scene`）、`output-annotation`（`selling-point-annotation`）；`role: 'output'`。 |
| `demoPosterImages` | 4 | `poster-reference`（720×960）、`poster-finished-scene`（720×960）、`poster-finished-selling`（720×1280）、`poster-finished-ingredient`（720×720）。 |
| `demoDetailImages` | 3 | `detail-preview-red-white`、`detail-preview-warm-brown`、`detail-preview-deep-blue`（720×2516 五屏长图样张）。 |
| `demoImages` / `getDemoImage(id)` | 20 | 以上全部按 `id` 的只读索引；`ReferenceImage = { id,label,alt,width,height,src,palette }`。 |

约定：**不要**在页面里引用外网图片、外链字体或生成远程 URL；需要新示例图时用本地受控 SVG/色块并在自己目录说明来源。
`demoPosterImages`/`demoDetailImages` 是预渲染的“静态样张”，用于历史/对照；页内实时版式预览请用
`POSTER_THEME_BY_ID` / `DETAIL_THEME_BY_ID` 的色板 + `posterCopies` / `detailCopyVersions` 自己用 React 渲染，
不要用字符串拼 HTML 或 `dangerouslySetInnerHTML`。

## 4. 预览提示与动作约定（`notices.ts`，U0 冻结）

```ts
// 标准动作（推荐）：本地状态切换后给出一条明确提示
const notice = previewNotice('generate-cognition', {
  target: '青柚气泡水',
  effect: '已切换到示例认知。', // 仅描述页面切到的示例状态，不要写成真实成功
})
setNotice(notice.text) // 或保存整个 UiPreviewNotice 交给自己的提示条/onNotice

// 自定义动作
const custom = createPreviewNotice('切换示例视图', { target: '分屏 2' })
// 明确未连接的入口
const blocked = unavailableNotice('真实上传', { target: '产品素材' })
// English
const en = previewNotice('export-poster', { locale: 'en-US' })
```

- `previewNotice(action: PreviewAction, options?: { target?, effect?, locale? }): UiPreviewNotice`
  - 返回 `{ kind: 'preview', action, label: 'UI 预览' | 'UI preview', locale, text }`；`text` 一定包含“UI 预览/未连接真实服务/不会调用模型、上传、写入持久存储或生成真实文件”。
- `previewNoticeText(...)` 仅返回 `text`；`createPreviewNotice(customLabel, options & { actionId? })` 用于页内额外动作；
  `unavailableNotice(featureLabel, { target?, locale? })` 返回 `kind: 'unsupported'`（“暂未连接真实服务”）。
- `PREVIEW_ACTIONS` 冻结了 55 个标准动作 ID（中英标签成对）。每页常用：
  - **U1**：`select-product` `create-product` `rename-product` `delete-product` `upload-material` `paste-material` `parse-material` `remove-material` `generate-cognition` `edit-cognition` `confirm-cognition` `generate-doc` `regenerate-doc` `save-doc` `confirm-doc` `open-doc-history`
  - **U2**：`select-product` `upload-photo` `select-photo` `set-main-photo` `remove-photo` `toggle-output-option` `generate-images` `retry-images` `export-images`
  - **U3**：`select-product` `select-template` `select-copy-draft` `edit-copy` `switch-size` `switch-theme` `save-poster-work` `open-poster-history` `export-poster`
  - **U4**：`select-product` `select-reference-poster` `analyze-reference-poster` `edit-breakdown` `edit-remake-copy` `toggle-remake-confirm` `generate-remake` `switch-remake-view` `open-remake-history` `save-remake` `export-remake`
  - **U5**：`select-product` `edit-handoff` `confirm-handoff` `select-framework` `select-detail-copy` `edit-detail-copy` `regenerate-detail-copy` `add-detail-screen` `reorder-detail-screens` `edit-detail-screen` `switch-detail-theme` `switch-detail-view` `open-detail-history` `export-detail-page`
  - 没有覆盖到的页内动作：用 `createPreviewNotice('中文动作名')`；也可以提出新增标准 ID，由 U6 统一补（本轮不改名）。
- `previewFooterNote(locale?)` 是统一的页脚只读说明，可直接渲染在所有五页底部。
- **硬约束**：点击控件不能无响应；不能写“已保存/已生成/已上传成功”却不展示示例结果；不能把示例结果标成真实生成。
  不调用 `fetch`/`XMLHttpRequest`/`WebSocket`、不读写 `localStorage`/`sessionStorage`/`indexedDB`、不触碰 `src/services/*` 或 `src/api/*`、不新建真实文件/下载。
  所有状态只保留在当前页面组件内，刷新回到确定初始样例。

## 5. 本地壳已接好的部分（U1–U5 不需要改）

- `src/local/shell-model.ts`：`LOCAL_REFERENCE_PAGES`、`resolveLocalPath()` 已包含五个 `/workbench/<page>` 路由；
  `LOCAL_TEAM_PAGES` 与原有团队演示不变。
- `src/app/navigation.ts`：`localReferenceNavigation` 顺序 `product-hub → product-images → template-posters → poster-remake → detail-page`，
  图标 `Package / Images / Palette / Sparkles / LayoutTemplate`，`groupKey: 'navGroupContent'`；标签/描述 key 在 `workbench` 命名空间中英齐全。
  旧 `navigation`、`showTeamPages` 未改，旧 dev/team-demo 导航不出现这五页（避免旧 App 死链）。
- `src/local/ui-reference/LocalReferenceLinks.tsx`：本地侧栏“内容创作”分组的五个链接（当前页高亮）。
- `src/local/LocalWorkbench.tsx`：五个路由用 `LocalReferencePageView` 包装，目前渲染 `PageStubs.tsx` 占位；
  **U1–U5 完成后由 U6 在 `LocalWorkbench` 里改为 lazy 导入各页默认导出组件**（U1–U5 不要改 `LocalWorkbench`/导航/i18n 表）。
- 五页页面根当前位于 `WorkbenchOutlet` → 默认 `.wb-page-area__scroll`（padding 32/36/48、自身纵向滚动）内，外层有
  `<div className="lw-reference-page" data-lw-reference-page="<page>">`。页面根按普通工具页约定写
  `display:flex; flex-direction:column; min-width:0` 即可；**不要假设 `workbench-tool-page` 的全高/零内边距**，
  也不要用 `position:fixed` 的整页布局（会盖住侧栏/抽屉）。`workbench-surface.ts` 的分段表本轮未改（不在 U0 白名单），
  U6/主控若统一补充分段 class，页面根无需更改。
- 全局样式只使用本仓令牌（`--background/--foreground/--card/--primary/--muted-foreground/--border` 等）；样式限定在页面根 class，
  不覆盖全局 `body`、侧栏、AI 抽屉或其它页面的选择器。深浅色和窄屏需可用；D05 右下角 AI 入口与面板由壳层唯一挂载，页面不得再挂。

## 6. U1–U5 组件交付约定

1. 只写自己的 `src/features/<路径后缀>/`（页面组件、同目录 CSS、本目录测试）；组件默认导出一个无必填 props 的 React 组件。
2. 不导入旧 `src/services/*`、`src/api/*`、`src/auth/*`、`src/agent/*`、`workbench-tasks`、`@/features/home/*`；不挂旧 Provider；
   不读取真实产品/账号/档案；不调用 DSH 或任何模型/API。
3. 不修改 `src/local/*`、`src/app/*`、i18n 总表、共享样例或其他业务目录；需要额外样例/动作先在交付说明里提出，由 U6 统一更新底座。
4. 只做 UI 参考：可见控件、分步、弹窗、空态、选中态、编辑态、示例结果、历史与失败提示均可交互；生成/上传/导出/保存全部走第 4 节约定。
5. 不要用 `dangerouslySetInnerHTML`；文本按纯文本渲染，用户可编辑内容不得执行 HTML。
6. 提交时给出：页面默认导出路径、已覆盖的原页状态清单、`onNotice`/提示实现说明、网络与持久化零调用证据、测试结果。
