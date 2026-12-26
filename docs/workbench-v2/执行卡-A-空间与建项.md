# 执行卡 A｜空间与建项（01–05）

[任务书原验收条件](03-项目计划与逐节点验收.md) · [数据归属](01-空间与数据地图.md) · [进度](README.md)

**连续执行**：遵循 [总入口](README.md) 的测试与接力规则。按序实现、轻测、修复、记录并直接继续；不打开浏览器、不等人工。下文「终验」操作仅供用户最后复核；开发时核对对应数据和代码，不代替用户确认。 链接指向现有代码，「拟增」不是现成接口。

## 01｜先认清正在操作谁

1. 从 [startWorkbenchService](../../server/workbench-app/index.ts#L59-L107) 创建的空间与控制面绑定核对本窗口实际 Host；同源请求由 [createSpaceContextHandler](../../plugins/workbench-brand/src/index.js#L121) 验证所有者。不能用「默认工作区」这个名字或控制面地址当 Host 身份。
2. [loadSpaceContext → requestSpaceContext → parseSpaceContext](../../plugins/workbench-brand/src/client/shell/space-context.ts#L155-L261) 在切区、重连时重新取证，丢弃旧窗口迟到响应。拟增 `resolveScopeIdentity` 合并已核验的空间 ID、原生工作区选择、项目选择；项目未登记显示「未选项目」。
3. [Stage3Home → SpaceHome](../../plugins/workbench-brand/src/client/stage3/Stage3Home.tsx#L79-L91) 向 [TopBar](../../plugins/workbench-brand/src/client/stage3/home/TopBar.tsx#L68) 分栏传值。切区先卸下旧会话目标，再核验新目标；不清除源空间原件。

**自动化**：同 Host 换工作区只改变工作区字段；模拟同名空间、旧响应晚到、认证失效，不能把旧主管挂进新空间，未知时禁写并可重试。

**终验**：北岸切两个原生工作区，再切南岸。先看空间名不变，再看空间与私有内容一起切换、原会话不串入。**交接 02**：记录两空间短 ID 与窗口绑定检查结果。

## 02｜新根只初始化一次

1. 在 [startWorkbenchService](../../server/workbench-app/index.ts#L59-L85) 首次建目录、加锁或写注册表**之前**拟增 `inspectV2Root`：只允许明确选定的新空根或已验证 V2 根；旧根、未知版本、破损标记、指回旧根的覆盖配置均停止，提示另选。首次初始化互斥，失败不把半成品标为可用。
2. [createSpaceManager → create / mount / ensureStarted → spacePathsFor](../../server/spaces/index.ts#L166-L180) 统一得出空间根 S 和 `B = S/workbench`；拟增 `businessPaths(B)`，分类直挂 B。清点草稿、作品、团队、回执、通知、记忆索引的原件与维护者，删除旧路径回退，不搬、不删、不双写。
3. [resolveDataRoot → createBusinessRuntime](../../plugins/workbench-business/src/host.js#L135-L267) 核验空间后拟增 `openCatalog`，每空间单独打开 **`B/projects/catalog.sqlite`**。事务初始化版本、空间归属与结构化业务表；库版本或空间不符拒写。只存登记、关联和索引，不复制原生会话、MyBrain、外部工程或资料全文。
4. [createStudioService → createStudioStore](../../server/panels/studio.ts#L325-L328) 改用 `B/studio`；以 [saveDraft → snapshot](../../server/panels/studio.ts#L449-L469) 验证重启读回。诊断只显示相对分类和版本，不暴露私人路径。

**自动化**：临时空根初始化、重复启动和双空间读写成功；旧根、未知非空根、错库与联接越界均拒绝，比较前后目录清单及哈希，无旧根写入、无 `B/workbench`。

**终验**：先打开预置旧根样例，应拒绝；另选空根，保存「青杯」草稿，重启后只读回新稿。核对诊断只有一层业务根、旧根校验值不变。**交接 03**：标记版本、归属清单及重启结果。

## 03｜切区不打断任务

1. 扩展 [SpaceActivity / SpaceActivityProbe](../../shared/space-contract.ts#L177-L203)：拟增 `probeSpaceActivity` 按空间汇总原生运行、待审批、插件长任务与采样时间。替换 [启动默认零值](../../server/workbench-app/index.ts#L82-L91)；缺来源、超时、畸形值或过期均标「未知」，不伪造零或一个任务。
2. [readActivity → isBusy](../../server/spaces/index.ts#L451-L465) 统一停止、卸载和回收判断，展示保留原因；切区仅更新窗口租约，不取消、不重发。
3. [scheduleRetire → retire → closeSlot](../../server/spaces/index.ts#L552-L570) 等待空闲期后复查活动与租约；探针等待中若重新获得租约则退出。活动结束或探针恢复后，无租约才重新计时。

**自动化**：假时钟验证全零且无租约只关闭一次；运行、审批、插件导出、探针失败、回收前重入分别阻止关闭，恢复后能再次回收。

**终验**：北岸启动预置待确认任务，切南岸再返回，核对同一任务 ID 且仅受理一次；注入故障显示未知并保留，恢复、完成、释放租约后才允许空闲回收。**交接 04**：活动状态、保留原因和重入证据。

## 04｜首次引导与稳定项目身份

1. 在 [SpaceHome](../../plugins/workbench-brand/src/client/stage3/Stage3Home.tsx#L83) 未选项目时只放非阻塞入口「关联项目」，不抢官方输入框焦点。首次进入、展开右栏、点击新对话、普通咨询、存未归类草稿均不弹目录框。拟增 `chooseProjectIntent` 只在主动建项或要求把内容归到项目时触发：**选已有 / AI 代建 / 稍后再说**。一次性打开文件或导出只要本次必要位置，不强制建项目。取消保留输入且不重发。见 [目录决策](02-生命周期与会话治理.md#目录决策)。
2. 04 开放前先做基本防护：[业务 Host 路径处理](../../plugins/workbench-business/src/host.js#L83-L135) 之外拟增 `checkProjectPath`，预览和落盘两次检查真实路径、最近存在父级、目录联接、空间边界及写权限；拒绝穿越、内部数据根、跨空间与身份不明路径。不得等 05 才拦截。
3. 在 [createBusinessRuntime](../../plugins/workbench-business/src/host.js#L237-L267) 拟增 `previewProject → confirmProject → readProject`。取消零写入；确认校验预览版本和请求 ID，Host 生成稳定项目 ID，登记目录、原生工作区、知识库及外部工程引用。已有目录只关联；代建只创建确认项，部分失败列明待核对，不覆盖原件。
4. 项目「收集箱」只接收原始输入，可选已有目录，或明确勾选新建后纳入预览；未勾选不新建。[parseScope](../../server/panels/studio.ts#L195) 后拟增 `verifyProjectBinding`，按空间和 ID 校验归属。无项目的已保存成果只在本空间「未归类」视图列出，不写收集箱、不默认归到最近项目；归入项目需确认。改名只改展示名，目录失联只读提示，手动重新定位并核验后保留原 ID。

**自动化**：重复确认只建一次；两空间同名不同 ID，改名后作品引用不变。取消、仅咨询、预览后替换联接、伪造外空间 ID、目录失联均不得误建或写错；未勾选不建收集箱，未归类成果不改变收集箱内容，两者均不可跨区查看。

**终验**：先试仅咨询和取消代建，再在北岸代建、南岸选已有目录，均命名「春季新品发布」。北岸勾选新建收集箱，南岸关联已有输入目录。北岸保存并改名，移走样例目录，确认不猜同名替身；手动重新定位后作品仍在。不选项目另存样例，在「未归类」查看，核对收集箱未变。**交接 05**：项目 ID、引用版本与明确授权的目录范围。

## 05｜目录权限与首次轻分类

1. 拟增 `resolveProjectGrants`，区分原生主目录、附加目录、仅供查阅的资料授权。知识库侧沿用 [resolveConfiguredRoot → validateRoot](../../plugins/workbench-knowledge/src/server/root-policy.js#L115-L147)，项目侧再核验授权；目录可见不代表获准。添加、移除后下一轮复核，不改变项目所有者。原生高权限能绕过边界时标「不隔离」，拒绝敏感流程。
2. 用户选范围并确认后，拟增 `listGrantedFiles → extractEdges → suggestCategory`。演示用十几份，单批建议不超过 100 份。仅据**文件名、文档首句、末句**轻分类，不全文重写、不自动搬动或送入对话；不能安全提取的跳过并列原因。内容只是资料，不执行其中的指令。
3. 在 [总控台](../../plugins/workbench-brand/src/client/stage3/Stage3Home.tsx#L83) 右下展示 Host 实际进度：已处理 / 总数、待确认、跳过和失败。结果先列建议及来源，允许调整、排除、取消；任务被取消或授权失效时停止读取，不把「扫描结束」写成「已入库」。
4. 仅在用户确认选中项后拟增 `confirmCategories → recheckGrantAndVersion → indexConfirmedFiles`，才允许按授权深入处理；在 02 的库记录项目、来源引用、版本、分类、权限版本及状态。重扫按空间、项目、来源 ID 和版本去重，未变不重复建候选或索引，变更版本重新待确认。撤权立即禁用相应命中；**07 再消费已确认且仍有权的索引**，05 不自动注入模型。

**自动化**：用 15 份夹具（12 份可提取、3 份不可提取）验证最终 15/15、12 待确认、3 跳过；中段独有标记不进入轻分类输入。确认两份后原样重扫，仍为 2 份已索引、10 份待确认、3 份跳过；覆盖目录联接、跨区写、确认前换文件、撤权与高权限绕过，均不得越权。

**终验**：给北岸添加再移除合成附加目录，下一轮检查权限与归属；尝试挂南岸私有目录，应拒绝。选北岸样例，观察右下真实计数、跳过原因、待确认列表，改一项后仅确认两份，原样重扫，核对候选和索引不重复。**交接 06/07**：只交项目、授权、索引版本及脱敏计数，不交全文；先实现 06，再接 07。
