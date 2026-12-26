# 创作页样例与验收矩阵

本文记录 12 个统一改造页的**可复用样例**与**分层验证边界**。接入步骤见 [创作页开发与复用指南](STUDIO-PAGE-DEVELOPMENT.md)。这里的“已接入”只说明代码与离线测试状态；真实目标宿主、真实模型和真实图片/视频/发布能力必须以对应证据另行验收。

## 1. 12 页能力与边界

| 页面 / pageId | 母版与样例入口 | 手改、稳定 ID 与候选 | 历史、交接与导出 | 当前边界 |
|---|---|---|---|---|
| 建立人设 `persona` | A 人设库；`restored/persona.tsx`、`persona/` | 身份/读者/表达字段与模板；稳定字段键；AI 结果候选审阅+撤销；失效引用逐项移除/重选 | `StudioHistoryView pageId="persona"`；档案/记忆提案/草稿采用分开确认；原生草稿交接 | 人设写入知识库/MyBrain 仍按既有权限与确认；不保存账号密码，不伪造默认人设 |
| 产品中心 `product-hub` | A 产品库；`restored/product-hub.tsx`、`product-hub/` | 单产品草稿列表/搜索、字段编辑、结构化 JSON 预览导入、可选 `intro`、洞察/卖点逐项编辑与证据、候选与撤销 | 历史/恢复/采用；归档预览冻结基线、回读后写回、已确认/未确认导出区分 | 同项目多产品并行草稿待 D01 存储升级；P05 跨页“用于创作”宿主接口不存在，页面只提示，不装作可用；`foundation-model.ts` 基类仍不含 `intro` |
| 产品细节图 `product-images` | B 画布；`restored/visual-chat/VisualTwoPaneStudio.tsx`、`visual/` | 文字方案草稿；参考授权与核验图片/裁切附件；默认两栏与旧版共用稳定草稿槽 | 业务历史（真实 `pageId`）、恢复、导出文字清单与已核验图片/裁切下载 | 无本地图层编辑，真实图片生成/局部重绘 `:generate/:edit-image` 保持阻断；不伪造回执 |
| 模板海报 `posters` | B 画布；同上 | 文字/版式方案草稿、参考与核验图片；共享历史 | 同左，只导出现有已核验内容 | 无模板图层独立编辑能力时不开放假按钮；不把参考图当成品 |
| 海报复刻 `poster-remake` | B 画布；同上 | 参考清单只读隔离；必须授权与有效参考；草稿/历史 | 无授权/参考时阻止；成品导出仅来自核验结果 | 同上；参考图绝不混入结果清单 |
| 电商详情页 `detail-page` | B+D；同上 | 逐屏文字方案草稿与单屏交接；核验图片 | 历史；导出清单逐屏列出缺失屏与未绑定项，不声称整页完成 | 屏幕↔图片尚未建立完整绑定；不开放假整页生成 |
| 爆款标题 `titles` | C 候选列表；`restored/titles.tsx`、`titles/{model,candidate,candidate-controller,useTitlesPersistence}.ts` | 手写/编辑/复制/收藏/排序/删除；稳定标题 ID；AI 生成与定向改写只进候选；采用/放弃/另存、单步撤销；按目标修订号判冲突 | `StudioHistoryView pageId="titles"` 默认已完成任务+作品版本；手存版本；三态交接；`referenceResult` 优先真实写入 | 真实生成需已授权执行适配器；`指哪改` 必须有本作品已核验会话，否则阻断并提示；不改历史旧版 |
| 短视频脚本 `video-script` | D 分镜；`restored/script-lab.tsx`、`script-lab/` | 分镜/口播增删改、稳定 ID、上移下移；AI 候选审阅+撤销；真实分段时长与合计（缺失标待填写） | 历史/原生交接；Markdown 下载；`ProcessPanel` 只读真实桥步骤或诚实空态 | 只产出文字脚本，不生成视频/配音；`runSnapshot` 无数据时不编造进度 |
| 直播脚本 `live-script` | D 流程；同上 | 段落/商品稳定 ID 与排序、真实时长、候选审阅+撤销；手动为主 | 历史、原生交接、Markdown 下载与真实步骤 | 不自动开播、不编造价格库存、不声称生成直播画面 |
| 小红书快捷创作 `xiaohongshu` | C 图文；`restored/xiaohongshu.tsx`、`xiaohongshu/` | 标题/正文/标签/配图建议；稳定页/项 ID；角度/提纲/生成/改写候选按基线校验、采用/另存/放弃与撤销；失败页重试 | 历史/草稿持久化；整篇 Markdown 导出；已核验图/裁片下载 | 参考库仅为页面本地草稿，不称永久库；图片生成状态只认核验附件；不登录、不发布 |
| 公众号快捷创作 `wechat-article` | C 文稿；`restored/wechat-article.tsx`、`wechat/` | 标题/导语/块正文/主题；稳定块/图 ID；`wechat-article:rewrite` 语义为正文改写而非排版；共享候选审阅+撤销；清空/恢复/清历史用共享确认弹窗 | 历史默认任务+作品版本；纯文本/Markdown/安全 HTML 下载；HTML 排除编辑器控件与脚本 | 后端 `wechat-article:rewrite` 目标仍是全正文（`targetItemId='content'`），逐块 AI 改写需改动共享动作合同；不自动群发 |
| 朋友圈快捷创作 `moments` | D 内容列表/日期计划；`restored/moments.tsx`、`moments/` | 按日期分组的计划项与手写项、稳定条目 ID、同日内排序、改日期/时间建议；`moments:day` 成功项保留、失败项单独重试；候选审阅+撤销；无 `moments:rewrite` 时只走原生“指哪改” | 历史与完整计划 Markdown 下载；草稿/版本记录真实来源 | 无真实图片附件能力，保持纯文本；计划只是文字，不建调度器、不自动排期或发布 |

**兼容入口**：`copy`、`extension`、`voice`、`digital-human` 仍保留统一外壳、历史与既有控件；`position` 并入 `product-hub`，旧链接与历史可读。它们不属于本轮 12 页的逐页深改样板。

## 2. 可复制的实现样例

1. **AI 候选、冲突与撤销（首选样例）**
   - 通用：`restored/shared/candidate/{model,use-undo,review}.tsx`、`titles/candidate.ts`、`titles/candidate-controller.ts`。
   - 页面：`titles.tsx` 显示旧值/新值、状态标签、采用/放弃/另存；`useStudioUndo` 记录操作前快照；目标修订号与文本共同判断冲突，改其他条/调序不误伤。
   - 其他消费者：`wechat/useWechatCandidate.ts`、`xiaohongshu/useXhsCandidates.ts`、`moments/candidate-controller.ts`、`script-lab/candidate.ts`、`persona/`。
2. **稳定 ID 与旧稿兼容**：`wechat/model.ts`（块/图 ID）、`script-lab/timing.ts` + `run-steps.ts`、`moments/model.ts`（日期计划归一化）、`xiaohongshu/pages.ts`、`titles/model.ts`。
3. **三态原生交接**：`studio-handoff-target.ts`（`placed/copied/failed`、严格 `targetSessionId` 校验、历史引用真实写入）；`studio-main.tsx` 只把 `placed` 报为成功；`titles/target-handoff.ts` 传递本页已核验会话。原生对话左侧停靠复用同一个官方会话：`chat/register.ts` 在注册时调用 `controller.attach()` 同步主对话归属，创作页调用 `chat/useNativeChatDock.ts` 的 `useNativeChatLeftDock(chatDock, pageId !== null, { width: 400 })`；不能停靠时保留右栏并给出原因提示。
4. **统一历史与已完成任务**：`restored/shared/history/*`、`stage3/taskCenter/{model,bridge}.ts`。页面只传 `pageId` 与真实回调；`StudioHistoryView` 用 `task-model.ts` 按 root+task 分组，目标缺失不回落首项，`openTaskCenterView` 复用任务中心。
5. **知识引用守卫**：`studio-knowledge-guard.ts`、`studio-knowledge/refs-check.ts`、`studio-knowledge/picker-state.ts`。失败时保留不可用项并阻止执行；`studio-main.tsx` 传入 `loadedBuckets` 让跨 remount 逐项核对成立。
6. **服务端存储与验证**：`server/panels/studio.ts`、`tests/local/rework/*-target.test.mjs`、`studio-host/*`（真实宿主脚本，需目标环境执行）。

## 3. 验证层级与本次结果

以下为最终隔离工作树的实测记录（2026-12-26，Windows，Node 24；不涉及目标生产账号、真实模型费用或外部发布）。

- **静态与构建门禁（最终构建后实跑）**：
  - `npm run typecheck`：通过（无 TS 错误）。
  - `npm run test:architecture`：PASS。
  - `npm run test:panel-reuse`：PASS；面板 56/56（生产 28 / 预览 28），标准控件复用 3820/3821 = 99.97%、违规 0，业务组合 61/61，控件皮肤违规 0。
  - `npm run build`：通过，所有自有插件生产 bundle 已重建。
- **目标纯逻辑 / SSR / 组件 / 隔离浏览器回归（`node --experimental-strip-types --test`）**：
  - 标题、共享候选、原生交接、知识引用、对话控制器与左停靠核心：**114 pass / 0 fail / 0 skipped**。
  - 公众号（含共享候选与 SSR，与核心用例有重叠）：37 pass。
  - 小红书：49 pass。视觉四页 + 交接目标：77 pass。脚本两页：32 pass；编辑领域守卫 5 pass。朋友圈：37 pass。人设：56 pass。产品中心：90 pass。任务历史跳转等：16 pass。以上各次运行均为 0 fail（部分环境相关用例在个别运行中 skip，均未计为通过）。
  - 说明：这些用例使用合成数据、受控替身或隔离页面，只证明规则、SSR 与隔离浏览器行为，不等同真实宿主/模型回执。
- **隔离真实浏览器（全新 `--home .local/final-home2`，真实 Chrome，1440×900；截图仅存 ignored `.local/`）**：
  - 12 页逐页打开：均为单一 Studio 根节点，`scrollWidth === innerWidth === 1440`、`scrollHeight === innerHeight === 900`，无整页横滚；控制台仅有一条既有的 `409 (Conflict)` 启动/默认数据请求，无页面脚本异常。
  - 爆款标题：手写并添加 → 单步撤销清空 → 再添加 → 保存版本 → 历史默认「已完成任务 (0) / 作品版本 (1)」→ 切作品版本看到 1 条只读记录 → 点「全部已完成任务」进入任务中心并带「仅本页交付 · 爆款标题」筛选 → 返回标题页恢复草稿。
  - 原生对话左停靠（标题页点「仅带到 AI 对话」）：`html[data-no996-split-side="left"]`，`--no996-split-left-width: 400px`、`--no996-split-width: 0px`，业务内容列 `margin-left: 400px`，唯一对话面板位于 `x=280, width=400`，`[data-no996-chat-root]` 数量 1；关闭后左右预留均归零、`margin-left` 清理，无第二条聊天或发送器。
  - 诚实边界：该全新测试 home 没有已绑定的工作区/模型活动会话，非严格「仅带到 AI 对话」打开了官方对话壳但未能写入输入框，页面如实提示“带入未成功”并保留本地草稿；这不是 `placed`。剪贴板兜底未在该无权限环境验证为 `copied`。
- **真实宿主/真实模型**：未验证。没有已授权的目标账号、模型凭据和外部目标宿主，`tests/local/rework/studio-host/titles-browser.mjs` 等依赖真实模型回执的脚本未作为通过证据；官方图片生成、附件上传、真实归档/发布同样未验证。
- **全量 `npm run test:local`（本轮在最终 dock 接线修复之前运行，未重跑全量）**：2156 tests / 1572 pass / **538 fail** / 46 skipped，退出码 1。按失败输出归因：约 **501** 个为系统临时目录 `EPERM mkdtemp`（Windows 环境权限，含 Playwright 临时目录；其中未改动的既有测试占多数），约 **37** 个非 EPERM 失败分布在 13 个文件，包含既有 `workbench-v2/adversarial/policy-core-b` 16 项、`brand.test.mjs` 4 项、旧产品浏览器测试/素材内容测试、以及既有打包守卫（如 `studios.test.mjs` 的 `studioBatchApi.ts` 输入告警）。不能据此声称全量通过；最终 dock 修复后只复跑了相关 chat 用例（22 pass）。
- **已知环境限制**：安装的 `@deepseek-ai/dsh-client-ui-primitives` 缺少部分 `Icon*OutlineRegular` 导出，部分旧浏览器测试在打包阶段失败或跳过（与本次页面改造无关）；不要把 skipped 计为通过。

## 4. 阻塞与条件项（未伪装完成）

| 项 | 状态 | 影响与下一步 |
|---|---|---|
| D01 多文档/多产品并行持久化 | 条件阻塞，未改存储格式 | 同项目同页仍只有一份 draft scope；需要负责人批准兼容 scope、文档身份、迁移/回退方案后另批实施。当前产品页明确为本地单草稿+会话暂存 |
| P05 跨页“用于创作”宿主 API | 阻塞 | 现有页面无可用 API 时显示明确不可用说明，不新增假按钮或复制产品库 |
| 视觉 `:generate/:edit-image`、本地图层/逐屏绑定 | 能力阻塞 | 官方宿主接口未提供可核验能力；仅保留文字方案、授权参考、裁切附件、历史与诚实导出 |
| Q01 批量/多作品计划 | 条件阻塞 | 现有能力不足时不新建调度器；单篇创作与既有真实批量/任务能力保持不变 |
| 真实目标宿主、真实模型、真实付费/发布回执 | 未验证 | 需目标环境、授权凭证与真实回执；隔离实例、合成 RPC 与 UI 冒烟不替代真机验收 |

## 5. 回退与数据注意

- 本轮未修改 `server/panels/studio.ts` 的存储格式，也未迁移正式数据；回退代码不会删除既有空间存储或会话。
- 新页面草稿的字段（如 `moments` 的 `date/timeHint`、`wechat` 的 `blockIds`、`product-hub` 的可选 `intro`）在新 normalizer 中可兼容旧稿；若回退到旧代码，先导出 Markdown/草稿备份，避免旧 normalizer 丢弃新字段。
- 回退某页改动时保留历史版本、交付台账与知识库原文；不要用清空历史或删除会话当回退手段。
