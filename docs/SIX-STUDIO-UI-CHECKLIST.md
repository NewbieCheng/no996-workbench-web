# 六工坊 UI 维护检查清单

适用范围：`plugins/workbench-brand/src/client/studios/restored/` 下的建立人设 `persona`、产品中心 `product-hub`、朋友圈 `moments`、公众号 `wechat-article`、小红书 `xiaohongshu`、短视频 `video-script`。本清单用于这六页的日常改动与回归，不改变 pageId、导航位置、数据归属与官方对话边界。通用规范见[组件库手册](COMPONENT-LIBRARY.md)、[开发指南 4.8–4.9](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制)与 [UI 设计规范](UI-DESIGN-SPEC.md)。

## 1. 当前界面结构

| 工坊 | 首屏输入与主动作 | 结果与次级入口 | 不可删减的能力 |
|---|---|---|---|
| 建立人设 | 几句话自我介绍，AI 补全人设 | 右侧三组档案逐项核对，编辑入口保留 | 模板/切换、完整档案、深度字段、候选、归档与记忆提案 |
| 产品中心 | 搜索或选产品，新建产品/继续分析 | 列表下三张摘要，点开进入原阶段详情 | 完整表单、三阶段分析、依据、定位章节、归档 |
| 朋友圈 | 今天想发什么，生成当天文案 | 下方比较文案，发布安排在后 | 周计划/跨周、重排、编辑复制、手动发布 |
| 公众号 | 输入想法生成或编辑已有正文 | 右侧同一篇文章的编辑与预览 | 素材/人设/产品引用、选题与提纲、模板、纯文本复制 |
| 小红书 | 原创笔记或参考复刻 | 右侧标题、正文、标签与预览 | 原创/复刻切换、平台限制、角度/提纲、素材管理 |
| 短视频 | 原创口播或爆款复刻 | 口播稿优先，分镜与手机预览按需展开 | 拆解、输入设定、复制/下载、提词器；直播脚本不受连带影响 |

三种布局并存：人设、公众号、小红书、短视频使用左右工作区；朋友圈上输入下结果；产品中心上列表下档案。共享的是控件、间距与排版，不强迫六页使用同一业务流程。

## 2. 改动前检查

- [ ] **保留页面外壳。** 使用 `RestoredRoot / RestoredHeader / RestoredBody`（`RestoredRoot` 自带 `.wb-ui`）；历史、更多、资料、归档、记忆入口沿用 `StudioHistoryView`、`StudioTopbarExtras`、`StudioAssetMenu`，不叠第二排标题、资料卡或自造顶栏。
- [ ] **只用公共控件。** `Button / IconButton / Pressable / Input / TextArea / SearchField / Select / Segmented / Checkbox / CheckboxGroup / Switch` 与 `Dialog / ConfirmDialog / SideSheet / Banner / EmptyState / SkeletonRows / Chip` 从 `shared/workbench-ui/client/ui.tsx` 导入；`Button` 仅 `variant=primary|secondary`、`tone=neutral|danger`、`size=md|sm`，`IconButton` 只留 `tone/size` 与必填 `label`；多选组用 `CheckboxGroup`。工坊组合仅用 `studio-ui.tsx` 的 `StudioDataTable / StudioActionBar / StudioSection / StudioSteps`。已有控件能组合就不新增，不恢复任何工坊控件包装器。
- [ ] **样式有边界。** `shared/workbench-ui/client/tokens.css` 是控件外观唯一来源；页面/领域 CSS 只写布局与领域可视化，不写 `.wb-*` 外观覆盖、不给有皮肤的公共控件挂领域皮肤类、不用裸 `button/input/textarea/select` 重置；自定义行/卡/链接式按钮用 `Pressable` + 领域类。`*.shared-controls.css` 只保留布局适配。颜色沿用语义 token 并同时覆盖亮/暗与 `html.dark`、`body[data-ds-dark-theme]`。
- [ ] **一个当前任务突出一个主动作。** 示例只在显式选用后填入，已有内容先确认覆盖；折叠项有值时显示摘要和清除入口；必填项、失败原因、取消与重试不得藏进折叠区。
- [ ] **状态如实。** 没有真实数据/能力时不显示假候选、假进度、假回执或假下载；加载用内容区 `SkeletonRows`，失败用 `Banner` + 重试并保留输入；空态用 `EmptyState`；草稿保存失败/同步冲突/瞬态提示走右下角 `StudioToastStack`，不在正文顶部堆常驻警告条。加载期间防连点，切换对象后迟到结果不得覆盖新稿。
- [ ] **布局与响应式。** 沿用品牌字阶、图标与主题；正文不加宣传横幅、大插画或多层卡片。按容器宽度收缩；分屏放不下时改上下排列或输入/结果切换并保留内容，不按固定原型宽度写死。`960px`/`700px` 是桌面窄窗口，手机端不适配（待定）。

## 3. 六页回归重点

- **建立人设**：草稿按空间/项目/页面隔离；模板切换不覆盖已有输入或先确认；逐组确认与“已填写/已确认”如实区分；候选未采用不覆盖原稿，采用一次只产生一个版本；归档与记忆提案须显式触发，确认人设不等于授权写记忆。记忆写入只走 MyBrain 既有通道。
- **产品中心**：列表/搜索/空态来自真实产品快照；三张摘要依次对应知识母文档、用户画像与消费场景、核心卖点，点击打开原阶段详情而非复制状态；上游修改后旧洞察/结论失效或重新校验；“确认本阶段”与真正归档入库分开表述；源资料读取能力不足时不伪造文件正文。
- **朋友圈**：当天生成绑定真实当天输入字段，不拿手写正文冒充已读排期；真实候选才可采纳/编辑/复制/换一批，换批取消不丢手改稿；发布安排保留本地时间、编辑、移除与覆盖确认；周计划/跨周/重排走次级入口，不新增自动发送或定时任务。
- **公众号**：已有正文可直接编辑与预览，不调用 AI，不受主题为空或 AI 未就绪限制；素材/主题/设置变化后旧角度与大纲过期提示仍有效；模板、排版预览与编辑共用正文；复制仅承诺已实现的形式，不伪造富文本导出或插图能力。
- **小红书**：原创笔记与参考复刻入口分离，复刻保留所选参考与更换/移除；保留平台标题/正文/标签限制与真实角度、提纲规则；只有文字/配图大纲时明确标注，不冒充真实封面内页或轮播；无真实图片能力时不提供假图片操作。
- **短视频**：原创口播输入绑定真实产品/主题字段，不靠假产品解锁；原创默认口播优先，分镜与手机预览按需展开；复刻保留拆解→成稿的先后与真实结果，不额外重复请求；复制/下载/提词器只取当前口播稿，提词器退出释放计时与滚动锁并恢复编辑位置；`live-script` 不随视频工坊改动连带回归。

## 4. 验收与证据

- [ ] `npm run typecheck` 通过；改公共层或面板登记后跑 `npm run test:panel-reuse`、`npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`；按影响页运行相关回归，例如：
  ```sh
  node --experimental-strip-types --test \
    tests/local/rework/restored-studios.test.mjs \
    tests/local/rework/studio-strategy-domain.test.mjs \
    tests/local/rework/studio-social-domain.test.mjs \
    tests/local/rework/studio-editorial-domain.test.mjs \
    tests/local/rework/studio-scripts-domain.test.mjs
  node --test tests/local/rework/studio-restored-browser.test.mjs tests/local/rework/studio-social-actions-browser.test.mjs
  ```
- [ ] 修改静态前端后 `npm run build`（预览包另跑 `node scripts/build-workbench.mjs workbench-views`），重启对应 Host 并刷新实际工作台。临时 `--home` + 合成数据走主路径，核对亮/暗、宽屏与 `820px`、右侧分屏拖窄、键盘、弹层焦点、空态/失败/取消、空间切换隔离，以及底部按钮不被悬浮输入框遮挡。
- [ ] 记录每项证据：`页面｜变更点｜复用组件/入口｜通过/失败/未测｜截图或日志位置`。纯 Node/SSR、静态门禁或构建成功不替代浏览器视觉与真实模型/Host 验收；未测项如实单列，不伪造成功。保留现有 `data-*` 钩子与业务断言，交互位置改变时更新测试步骤而不是删除断言。
