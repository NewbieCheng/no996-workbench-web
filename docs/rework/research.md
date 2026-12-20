# 派工依据｜哪些已验证，哪些还只是设计目标

2026-12-20，工作树 `feat/desktop-plugin`，HEAD `261c3ff` 加现有未提交改动，Node 24.22.3。**本轮没有改产品实现**。验证样本是项目锁定的官方 Web `0.3.0-rc.4`，不是当前开发助手的桌面配置。下列「实测」也不等于界面改造已完成。

## 实验 A：两个不同的人可以共用一个预设吗？可以

在 `.verify/design-review/dual/` 内复制本仓 `tests/local/workbench-stage3/bind-probe.test.mjs` 及同级探针夹具，保留相同目录深度、原有 58 项和探针超时，独立输出到 `dual-results`。临时 HOME、合成工作区、官方 Host、官方团队工具、确定性假模型。两次临时脚本准备因变量重名未进入测试，改成独立作用域后通过。**最终 61 项通过，0 失败，约 12 秒**。证据 `dual/out3.log` 及 `dual-results/2026-12-20T02-13-58-506Z-3afe6a9a/`，本地不提交。没有真实模型、凭据、付费、线上发布。

复现给 10：不要把下面三项错算到仓库原版 58 项。把新增情形放到新测试的 Host 重启后、最终写 facts 前，独立作用域；原来拒绝非白名单预设的负例必须保留。

1. 已有 `xiaowang` 使用 `no996-brand-copywriter`，在同一根下用假模型脚本再派 `subagent`，`name=writer-two`，`agent_preset=no996-brand-copywriter`，沿用 `MEMBER_INTRO` 触发词。读取根的 `subagentCatalog`，出现两个不同子会话 ID，原成员仍在。实验用名字找夹具，不允许产品按名字绑定。
2. 分别按两个 ID 读 `session/projections`，两者 `values.agentPreset` 都为 `no996-brand-copywriter`。
3. 对第二个 ID 发送 `subagents/prompt`，策略 queue，触发原 `MEMBER_BUSY_SECOND` 回复。第二人收到对应 `messageId` 的 inbox claim 和回复；观察窗口内第一人没有新增 turn。

**证明范围**：同预设双实例及定向通信可行；不证明两人同时忙、第二人再次重启、精确选 Skill、前端持久绑定或真实模型质量。10 必须补这些隔离用例，再切生成规则。不为试验修改用户 profile。

## 实验 B：为什么现在不能直接把 29 个 ID 替换为同一个？

用 Node `stripTypeScriptTypes` 提取并执行 `Stage3Home.tsx` 当前 `seatedRoleByMemberId` 的原函数体。构造岗位 a、b，工位 0、1，预设均为 writer；成员 one、two 的 `agentPreset` 也均为 writer。

|成员顺序|实际返回的成员→岗位|需要的结果|
|---|---|---|
|one, two|仅 one→a|有显式绑定时 one→a、two→b|
|two, one|仅 two→a|与上行完全相同|

原因：每岗 `find` 取同一第一人，去重又跳过第二岗。其他成员选择也有类似写法。**先改绑定，再减预设**；无显式证据时两岗都不可直接投递。保留 ID 匹配作能力校验，不作员工身份。29 来自 7＋4＋5＋7＋6 个模板位置；不代表 29 位员工在运行，更不代表 29 个专业。

## 实验 C：小岛实际有几个人？

直接导入品牌 `stage3/island/characters.ts`，`new Characters()`，依次 `draw(0,-1)`、`draw(0,0)`、`draw(0,6)`。`poses.length=7`；对应 `voxels.mesh.count` 为 **236、244、244**。这是体素实例数，不是人数。`stage.ts` 只传 time、selected，绘制函数无成员集合且遍历全部 7 个 pose；选中仅多一组高亮。`Island.tsx` 的座位映射能控制名牌，但不能让这些体素消失。直接查看 `wide.webp` 还发现静态回退图里已经有人物。结论：06 必须同时处理网格、名牌、命中、静态图。尚未验证修改后的可见数、GPU 性能或其他静态图。

## 静态核实 D：官方插槽能做什么

以下仅为本仓依赖源码和[上轮侧栏实测](../probes/sidebar-06.md)支持的事实，不冒充本轮浏览器交互。

|本地包内路径（均相对 `node_modules/@deepseek-ai/`）|事实|派工含义|
|---|---|---|
|`dsh-client-ui-sidebar/src/client/contract/slots.ts`|`sidebar.panellist` 是列表；有 `pinned`、`onPinnedChange`；Plugins 例外。`sidebar.workspaces` 是整个 single 区域|能固定/取消部分入口，不等于能拖动原生任意分组；不能把替换整个工作区当加一个按钮|
|`dsh-client-ui-workspace/src/client/`|工作区插件注册整个浏览区域，并有目录和会话子槽；未在所查契约中找到直接改标题点击的证明|04 先证明可保留原生搜索、目录、菜单与弹窗；做不到先报最小补丁范围|
|`dsh-client-ui-conversation/src/client/skeleton/ConversationMainPanel.tsx`|主面板调 `renderFactorySlot('conversation.content', {variant:'main',…})`|主会话依赖所属上下文，不能直接复刻一个输入框|
|`dsh-client-ui-subagent/src/client/sidebar-chat/index.tsx`|官方子会话侧栏已有 `variant:'embedded'`、`SessionProvider` 和固定视图|这是值得复用的先例，不是任意根会话可悬浮的证明；07 先做同一主会话收放试验|

## 静态核实 E：可复用与不能假定已完成的部分

- `server/control/page.ts` 现有 `autoEnter` 和显式选择分流。用户图中的等待卡确实写在首屏；**没有证据说明持续卡住的具体原因**。01 需分别验证裸地址、授权链接、过期和冷启动，不能删掉授权检查换取直进。
- `plugins/workbench-memory/src/client/index.tsx` 已有 memories / proposals / traces；知识库同路径已有 home / library / projects / skills / recent。两者都有主区及会话相关入口，适合重排而不是重建库。尚未证明「优秀案例」等统计口径。不能把当前页条数当全库数量。
- 现在的模型面板主要是只读目录，见[模型探针](../probes/providers-09.md)。静态订阅兼容信息、实际注册、登录、路由、额度分别判断。没有依据新增支付业务。
- 原 43 项去向在[业务视图清单](../phases/03-views.md)；离线参考不是正式业务。历史原型可以解释截图，不能把退役运行时整个移回项目。原设计中的全屏岛、画布和抽屉未在本轮实现或复验。
