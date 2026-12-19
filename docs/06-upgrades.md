# 06｜官方内核升级与兼容性

[总计划](super-workbench-plan.md) · P1.5 首次演练，此后每次升级复用。产品维护者发布兼容组合，不要求用户自行更新 SDK 或合并源码。

## 哪些东西一起更新

当前新链根生产直接依赖 `@deepseek-ai/dsh@0.3.0-rc.4`、`@deepseek-ai/dsh-web-app@0.3.0-rc.4`、`@deepseek-ai/dsh-web-frontend@0.3.0-rc.4`；旧 `@deepseek-ai/dsh-sdk-client` 已移除，不再通过 SDK 中转。

P1.5 已验证把实际使用的 DSH/Web 装配显式纳入生产清单；升级时不得依赖开发依赖、隐式提升、全局命令或用户桌面安装。旧 SDK 已按 [05](05-migration.md) 删除，不要恢复。不要盲升 DSH、浮动跟随 latest 或只换上游包之一。

每个发行版本保留一行：产品版本｜DSH/Host/Runtime｜Client/Web 包组合｜Node/平台｜插件版本及兼容范围｜数据格式｜上游 tag/commit 或包来源及完整性｜锁文件修订｜补丁号｜验证结果｜可回退版本。未知写待验，不推定版本号相同就能兼容。

## 升级操作顺序

1. **定基线**：记录当前稳定组合、变更说明、破坏性变更、许可及最低环境。独立目录锁定候选版本，比较导出、插件依赖、配置、默认启用项、插槽 owner/props、授权和数据格式。
2. **先跑原版**：临时空 HOME 装配官方 Web，核实启动注入、身份校验、连接与退出。原版失败先排依赖，不能用业务补丁掩盖。
3. **逐层恢复定制**：配置 → 主题 → 公开插槽 → 业务插件 → 仍必要的外壳补丁。逐项核对 [08](08-reuse-patches.md)。上游已有能力就撤掉旧补丁；冲突时只审受影响文件，不整仓覆盖或自动强套补丁。
4. **验证两种安装**：空环境走 [07](07-startup-distribution.md)，脱敏旧格式样本走升级、重复启动和恢复。核对无冗余首启弹窗、账号按需配置、会话历史、审批与拒绝、停止、流式重连、团队与工具、插件卸载、主题键盘和内存。已接多空间时复验 [04](04-spaces.md)，已接记忆时验证撤权与唯一写入。未接能力单列，不能标绿。
5. **回退演练**：停止候选写入并释放租约；恢复上个验证组合和匹配的数据副本，检查会话与作品引用、未决任务、授权范围。不可逆变更必须先完成备份恢复演练；严禁两版本同时写同一根。失败保留稳定版本并登记原因。
6. **发布判定**：记录原版与定制版各自结果、性能差异、补丁增删、未验项和恢复步骤。必要安全提示消失、重复发送、串空间、数据损坏或无法回退均阻止发布。模型实测和正式发布另获批准。

P1.5 应在迁移大批页面前完成一次基线复装、定制撤销与恢复。若无可用候选版本，只能记录同版演练；跨版本兼容仍待实测。后续升级失败先定位到具体插件或补丁，不恢复旧 SDK 产品链路。

## P1.5 同版演练结果（2026-12-19）

- **锁定基线**：Node v24.22.3；根生产直接依赖 `@deepseek-ai/dsh@0.3.0-rc.4`、`@deepseek-ai/dsh-web-app@0.3.0-rc.4`、`@deepseek-ai/dsh-web-frontend@0.3.0-rc.4`；官方 CLI 实测 `0.3.0-rc.4`。P5 已从 `package.json`/锁文件移除 `@deepseek-ai/dsh-sdk-client` 并执行 `npm prune`。
- **官方原版/空 HOME**：A1 在全新临时 `DSH_HOME`、workspace、port 0 下启动成功，自动生成 web profile（bundles: dsh-base、dsh-web-app）；登录 303→Cookie→首页 200；无 Cookie 401；同 HOME 二实例被锁拒绝；停止后释放锁可复用。`tests/local/native/official-host.integration.ts`（6 项）与 `.verify/p1-native/summary.md`。
- **定制撤销/回退**：lead 用正式 `server/workbench-app` 启动同一数据根：
  - 正常模式：4 自有插件（brand/views/memory/business）加载，首页品牌平面指挥。
  - `--disable-plugin no996-workbench-brand`：品牌退出，官方 DeepSeek 品牌与原生 hero/输入框恢复，其余插件仍在；无弹窗、无错误请求。
  - `--baseline`：4 自有插件全部不加载，只跑官方 Web + L0 配置，返回官方界面 200、无弹窗。
  证据：`.verify/lead-p1/rollback-no-brand/`、`.verify/lead-p1/rollback-baseline/`。
- **首启配置依赖**：`config/workbench-web.patch.yml` 的两个官方字段 `ui-settings-models.credentialOnboarding`、`ui-settings-general.welcomeNoticeVersion`；升级若上游改名/删除或欢迎版本号变化，先复现原版再改此层，不沿用失效字段、不加补丁掩盖。品牌停用由插件自身释放槽位恢复官方，不通过配置禁用 `ui-brand-official`。
- **未验**：没有可用的下一版本候选，未做跨版本升级；未做真实 `npm ci` 干净机器离线全量复装、未做发布物备份恢复/回滚演练、未做真实模型与数据升级演练。P6 分发前必须补做。
