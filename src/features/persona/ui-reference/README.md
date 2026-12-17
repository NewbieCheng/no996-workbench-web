# U7 人设与写作记忆 · 独立 UI 参考

`src/features/persona/ui-reference/` 下的独立、可操作 UI 参考页，默认导出
`PersonaReferencePage`（无必填 props）。它不导入旧版 `src/features/persona/PersonaPage.tsx`、
`src/services/persona`、`src/api`、`src/agent` 或任何 IndexedDB / 网络 / 存储代码；
所有人物、样文、记录、版本都是本目录 `fixtures.ts` 的虚构样例，只存在组件内存中。

## 文件

| 文件 | 说明 |
|---|---|
| `PersonaReferencePage.tsx` | 默认导出页面：页头、模式/视图/布局切换、示例生成、候选选择、主档、记录与确认弹层 |
| `PersonaFormPanel.tsx` | 简易版 3 步表单 + 高级版 4 步问卷（必填校验、错误态、填入示例、保存草稿、生成示例方案） |
| `PersonaGeneratingPanel.tsx` | 示例生成过程（不调用模型，点击后载入预置候选） |
| `PersonaSelectPanel.tsx` | 3 套主定位 × 3 套表达风格的单选、上下文折叠、保存主档 |
| `PersonaProfilePanel.tsx` | 人设主档 Hero、5 个核心模块、单模块/全局编辑、旧版原文折叠 |
| `WritingMemoryCard.tsx` | 补丁 02 新增：人设摘要、表达偏好、样文、明确纠正、候选提取/采用拒绝/确认、缺口、规则、版本回退 |
| `PersonaPreviewPanel.tsx` | 左侧账号卡预览 / 生成过程 / 档案目录导航 |
| `PersonaRecordsPanel.tsx` | 记录历史：卡片/列表、打开、设为默认、行内重命名、空态 |
| `model.ts` | 纯函数模型：问卷归一化与校验、账号卡 Markdown 解析/组合/补丁、写作记忆提取/确认/编辑/回退、记录更新 |
| `fixtures.ts` | 本页虚构样例（3 份记录、候选方案、问卷、旧版原文、写作规则与版本） |
| `persona-reference.css` | 全部选择器限定在 `.persona-ref` 下，只用本仓主题令牌，支持深色与窄屏 |

## 已覆盖状态

- 工作台：简易版 3 步 / 高级版 4 步问卷、步骤校验错误、填入示例、保存草稿、新建人设确认。
- 示例生成：生成中面板、取消返回、查看示例结果（载入预置候选）。
- 候选选择：3 套定位 + 3 套表达风格单选、未选满禁用保存、返回编辑问卷、候选缺失空态。
- 人设主档：已保存/默认/演示数据徽标、主定位与表达风格标签、5 模块浏览、单模块与全局编辑、旧版原文折叠、空态与旧版文本回退。
- 写作记忆卡：摘要与对齐字段、表达偏好/样文/明确纠正、提取候选与差异预览（原句、分析、待确认数）、采用/拒绝、确认应用、待确认缺口、已确认规则、版本记录与回退、空态。
- 记录：3 份示例记录、卡片/列表布局、打开档案、设为默认、行内重命名（空名称/失败错误）、空态、加载态文案。
- 错误与确认：必填错误、空样文提取错误、「演示保存失败」模拟保存失败（保留草稿）、清空记录确认弹层、新建人设确认弹层、清空后空态与「恢复示例数据」。

## 预览提示与只读约定

- 统一使用 `src/local/ui-reference` 的 `createPreviewNotice` / `unavailableNotice` / `previewFooterNote` / `UI_REFERENCE_LABEL`；
  所有「保存 / 生成 / 设为默认 / 重命名 / 清空 / 复制 / 导出」都只改变本页状态并给出明确「UI 预览」提示。
- 不调用 `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `sendBeacon`；
  不读写 `localStorage` / `sessionStorage` / `indexedDB`；不创建文件、不写剪贴板、不使用 `dangerouslySetInnerHTML`。
- 唯一 DOM 写入面：左侧目录点击后用 `scrollIntoView` 跳到当前页面模块；无网络与持久化副作用。

## 验证

```powershell
node --experimental-strip-types --test tests/local/ui-reference/persona.test.ts
```

测试覆盖：虚构样例与不可变复制、问卷归一化/进度/校验/继承、账号卡与主档 Markdown 解析/组合/模块补丁、
写作记忆提取/预览/确认/拒绝/手动编辑/回退、记录重命名/默认/新建/主档组合/模块编辑、共享提示契约，以及
源码导入白名单、网络/存储/注入零调用、状态文案与 `data-*` 钩子、CSS 作用域与令牌检查。

接入说明：本目录不改导航、壳层、`package.json` 或其他业务目录；主控接入时从
`@/features/persona/ui-reference/PersonaReferencePage` 默认导入即可。
