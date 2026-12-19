# 阶段一交付与交接｜「记忆」×「知识库」双插件（M1）

2026-12-19 · 基线分支 `feat/desktop-plugin` / `collab/desktop-plugin` · 目标 DSH `0.3.0-rc.4` · Node `24.22.3` · 依据[双插件实施书](desktop-memory-knowledge-plan.md)§1–§8。

> **交付级别：M1 已完成并验证**——两个可独立安装、带原生主面板与会话右栏、真实读写、工作台默认装配的管理包；知识库通过 11 目录、本地自动更新（T8）与本地 Skill 识别（T9）验收。**M2 未实施**（每轮自动召回/注入、自动摘记、绘图回执、授权归集与撤权联动），缺口见 §7。未 commit / push / 发布；`dist/`、`.verify/` 为本地交付/证据目录，不提交。

## 1. 交付物

| 交付 | 路径 | 说明 |
|---|---|---|
| 记忆插件源包 | [plugins/workbench-memory](../plugins/workbench-memory/README.md) | 包名 `no996-workbench-memory@0.1.0`，独立可装 |
| 知识库插件源包 | [plugins/workbench-knowledge](../plugins/workbench-knowledge/README.md) | 包名 `no996-workbench-knowledge@0.1.0`，独立可装 |
| 可直接解压目录 | `dist/phase1/unpacked/no996-workbench-memory/`、`dist/phase1/unpacked/no996-workbench-knowledge/` | 含 `package.json`、`cordis.patch.yml`、`lib/host.js`、`lib/client.js`、`locale/{zh,en}.json`、`icon.svg`、`README.md`、`src/`、`scripts/build.mjs` |
| 本地压缩包 | `dist/phase1/no996-workbench-memory-0.1.0.tgz`、`dist/phase1/no996-workbench-knowledge-0.1.0.tgz` | 可直接 `dsh plugin --profile web add <tgz>` |
| 校验清单 | `dist/phase1/SHA256SUMS.txt` | 两个 tgz 与解压目录关键文件的 SHA-256 |
| 一键打包脚本 | [scripts/package-plugins.mjs](../scripts/package-plugins.mjs) | 重建两包产物 → 暂存 → tar → SHA256SUMS；不触碰 profile/数据/网络 |
| 工作台装配 | [server/workbench-app/adapter.ts](../server/workbench-app/adapter.ts)、[bundle-registration.ts](../server/workbench-app/bundle-registration.ts) | 默认加入知识库；记忆/知识库以官方 profile bundle 登记进各空间 `DSH_HOME`，其余插件仍走 overlay |
| 证据目录 | `.verify/phase1/`、`.verify/qa-phase1/` | 日志与浏览器截图（git 忽略） |

**压缩包哈希（2026-12-19 15:32 构建）**

```text
ae8a528d70a9092f923ebbafb4d31b27805d84bb65f37897cd88873251195de6  no996-workbench-memory-0.1.0.tgz
4398bbef82c1b9b4911caaca4f00d22fb3a66966b4cf8b7ac7339e067023fc6e  no996-workbench-knowledge-0.1.0.tgz
```

完整文件哈希见 `dist/phase1/SHA256SUMS.txt`（含两包 `lib/host.js`、`lib/client.js`、`package.json`、图标与 locale）。

## 2. 两个插件分别交付了什么

### 2.1 记忆（`no996-workbench-memory`）

- **独立安装**：不要求先装知识库、品牌插件、工作台或 Mnemon；Host 双半产物自包含现有 `server/brain`（MyBrain 唯一正式库）与 `server/memory-engine`（No996 Memory Engine）编译结果，仅 Node 内置模块外置。
- **原生落座**：`sidebar.panellist` id `no996.workbench-memory`（「记忆」，order 40）→ `main` 同 key；`conversation.session.panel.section` id `no996.memory.summary`（「记忆」，order 50）。`inject = ['slots','layout']`，样式限域 `.nwm-*`，卸载清理槽位/样式/定时器/旧回包。
- **界面配置数据根**：未配置时面板显示 SetupView，输入绝对路径 → `POST /api/workbench-memory/config {dataRoot}` → 持久化 `no996-workbench-memory.json` 并热切换 `createBrainService` + `createMemoryEngine`（旧请求用旧 runtime lease，不写新服务）；`config.dataRoot` 或环境变量锁定时只读展示并返回 `403 ROOT_LOCKED`。拒绝相对路径、盘根、HOME/DSH_HOME 本身、MyBrain/记忆引擎/知识库目录及设置损坏（fail-closed）。
- **真实读写**：搜索、筛选、新建、编辑/改作用域、CAS 保存、版本历史、提案创建/接受/拒绝、冲突保留双方/覆盖、召回 traces、会话绑定只读查询。
- **会话右栏**：按真实 `sessionId` 显示作用域、最近召回记录（仅引擎历史审计，明确标注“自动召回未接入”）、待审提案数；提供「查看依据」「待审」「刷新」。`暂停本次` 诚实禁用并说明当前无注入可暂停；不伪造“本轮已提供”或暂停偏好。按钮经 module-level intent → `layout.selectPanel` → `dismissOverlay` 打开主面板对应区域。
- **未接（M2）**：官方对话每轮自动召回/上下文注入、输入区记忆开关与依据、自动捕获/复盘触发、跨 HOME 共享。`nativeTurnInjection: false`、`crossHomeSharing: false` 在 meta 中保持诚实。

### 2.2 知识库（`no996-workbench-knowledge`）

- **独立安装**：不依赖记忆插件或工作台；首次在面板配置/确认库根，不扫描 HOME。
- **原生落座**：`sidebar.panellist` id `no996.workbench-knowledge`（「知识库」，order 45）→ `main` 同 key；`conversation.session.panel.section` id `no996.knowledge.summary`（「知识库」，order 60）。不替换 `conversation.chat.aside` 或既有 section，不自动选中面板。
- **老板 11 目录**（精确名称与顺序，见插件 README 与 `TOP_DIRS`）：`00-总控台`、`01-关于我`、`02-用户与客户`、`03-收集箱`、`04-业务项目`、`05-学习与情报`、`06-知识与方法论`、`07-内容资产`、`08-AI工具与工作流`、`09-复盘与成长`、`10-历史归档`。`bootstrap/preview` 只读展示每个目录 `missing/existing/conflict`；`bootstrap/confirm` 只补缺零覆盖；二级模板可选（默认跳过，`subdirs` 精确到 `一级/模板子目录`），不预建上百空目录。
- **项目与最新交付**：创建项目在 `04-业务项目/<分类>/<项目>/` 生成 8 个子目录、`00-项目说明/README.md` 并更新 `00-总控台/05-项目管理/项目索引.md`；总控台/项目卡显示目标、负责人、下一步（缺字段「待补充」），最新交付由人从项目内文件指定；新增文件只进入 `drafts` 提示，不顶替正式交付；`00` 一键打开交付原文。
- **文档与搜索**：目录树、Markdown/文本新建/编辑/CAS 保存/移动/软删除（进 `.no996/trash/`）、搜索默认排除 `10-历史归档` 并可显式包含；冲突 409 保留草稿；二进制只标识不解析。
- **本地自动更新（T8）**：Host 独占 `fs.watch` + 2.5s 兜底轮询（可配 `NO996_KNOWLEDGE_POLL_MS`）+ `GET /changes?since=&wait=` 长轮询；按内容哈希增量对账，重复扫描/自写回声不增修订；外部修改项目 README / 新增草稿 / 移动删除后，总控台、项目卡、已展开搜索与原生会话右栏自动刷新（实测 0.8–2.3 秒，均 < 5 秒）；库根离线只标记 `missingRoot` 不删状态，恢复后补齐；监听失败降级 `poll` 并显示。
- **会话右栏**：真实 `sessionId` + `/session/binding/get|set` 持久化项目绑定与已选取资料；展示绑定项目、下一步、最新交付、更新提示（每会话 seen revision + 「知道了」）、已选资料；支持项目下拉、选取/取消资料、「打开知识库」及快捷页签；无 `projects[0]` 冒充；未绑定/缺失/离线/只读/错误分别可见；打开主面板走 intent 并定位项目/文档/技能/更新。
- **本地 Skill 识别（T9）**：仅识别 `08-AI工具与工作流/01-Skills技能库/<技能名>/SKILL.md` 整包；显示名称、用途、来源、声明版本或本地修订 `rN`、整包 hash、最近变更、有效/错误、DSH 生效版本「未知（插件不安装、不启用）」。修改单个附属资源 → 整包 hash 与 revision 递增；重复扫描不新增；无效 `SKILL.md` 保留上次有效记录并标 `invalid`；不执行脚本、不联网、不安装启用、不扫描宿主目录。
- **锁与权限**：每规范化库根 `.no996/host.lock`（pid + instanceId）；第二存活实例只读，全部写动作 `423 LIBRARY_LOCKED`，不覆盖状态；释放/死进程陈旧锁可接管。同源 `/api/workbench-knowledge` 走官方 `auth:'required'` + owner 校验（匿名 401、非 owner/跨源 403），拒绝路径穿越、越界符号链接/junction、MyBrain/记忆引擎交叉包含、盘根/HOME/DSH_HOME。
- **未接（后续）**：远程 Skill 订阅/隔离暂存/人工换版（T10）、M2 自动归集 `inbox/offer` 触发、来源变化联动记忆复核、FTS5/Embedding/图谱/书架。

## 3. 工作台默认装配与官方「插件 → 已安装」

- `DEFAULT_WORKBENCH_PLUGINS` 现为：`brand` → `views` → `memory` → `knowledge` → `business`；`server/business/system-overview.ts` 新增加 `知识库` 内置行并把 `我的记忆` 改为 `记忆`。
- `server/workbench-app/bundle-registration.ts` 在每个空间官方 Host 启动前检查该空间独占 `<DSH_HOME>/profiles/web`：仅当记忆/知识库未登记或 `node_modules` 链接失效时调用官方 `dsh plugin --profile web add <插件目录…>`（一次可加两个），子进程清除继承的 `DSH_*` 并强制空间 `DSH_HOME`；同 HOME 在进程内串行、跨进程由官方 profile 锁保护；不手写 node_modules、不伪造列表。
- **不重复加载**：成功以 bundle 登记（含停用保留安装）的记忆/知识库不再写入 `.runtime/plugins.patch.yml` overlay；只有登记失败且未禁用的受管插件回退 overlay（事件 `bundle-failed`，列表不会伪造出现）。
- **已验证**：真实浏览器里官方「插件 → 已安装插件」同时显示「知识库」「记忆」两张卡片，各自标题、描述、自绘图标与启用开关正常（截图 `.verify/phase1/dual-06-installed.png`）；真实双装 profile 中 `.runtime` overlay 不含这两包（由集成测试与 bundle-dev 测试断言）。
- **停用/回退**：
  - 用户在官方「插件」页关闭开关 → 官方仅把包移出 `dsh.profile.bundles`，保留依赖/链接/数据；重启后 adapter 尊重已停用状态，不自动重新启用；再打开即恢复。
  - 启动参数 `--disable-plugin no996-workbench-memory` / `no996-workbench-knowledge` → 首次仍以官方 CLI 安装但移出 bundles（列表可见且关闭），不写 overlay，不删数据。
  - `--baseline`（`disableAllPlugins: true`）→ 不登记新 bundle、不写 overlay；若空间已登记过受管包，仅移出 bundles，回到官方原版启动，数据保留。
  - 手动回退：删 `dist` 不影响运行；卸载用官方 `dsh plugin --profile web remove <包名>`；恢复插件源码前先停 Host，保留 `<dataRoot>/MyBrain`、`<dataRoot>/超级AI助理`、`workbench/` 数据。

## 4. 数据布局与隔离

- 记忆：`<空间数据根>/MyBrain/`（唯一正式库）、`<空间数据根>/workbench/memory-engine/`（引擎设置/绑定/traces）、`workbench/brain/search-index.sqlite`（可重建索引）；插件设置 `<DSH_HOME>/plugin-data/no996-workbench-memory.json`（或 `NO996_MEMORY_SETTINGS_DIR`）。
- 知识库：默认建议 `<空间数据根>/超级AI助理/`（仅确认后创建），私有状态 `<库根>/.no996/`（`knowledge-state.json`、`host.lock`、`trash/`）；插件设置 `<DSH_HOME>/plugin-data/no996-workbench-knowledge.json`（或 `NO996_KNOWLEDGE_SETTINGS_DIR`）。
- 两包默认互不依赖；知识库不能把根指向 `MyBrain`/记忆引擎/知识库私有目录或交叉包含；记忆根可同时包含 `MyBrain` 与同级 `超级AI助理`。不同 HOME/空间互不读写；没有跨 HOME 共享。
- 所有验证只使用 OS 临时目录、临时 `DSH_HOME`、临时工作区与 port 0 回环，不读取真实 `~/.dsh`、真实 MyBrain/知识库或个人凭证；不调用真实模型。

## 5. 安装与使用

```sh
# 方式 A：本地压缩包（隔离示例）
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add dist/phase1/no996-workbench-memory-0.1.0.tgz dist/phase1/no996-workbench-knowledge-0.1.0.tgz
# 或解压目录 / 仓库源包目录
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add plugins/workbench-memory plugins/workbench-knowledge

# 启动该 DSH_HOME 的官方 Web（不注入数据根时面板首次会显示配置向导）
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js --profile web --no-open --host 127.0.0.1 --port 0
```

- 首次进入：左侧「记忆」/「知识库」入口（工作区列表上方）；记忆填数据根并保存；知识库填库路径 →「检查目录」→ 确认 11 目录（可选二级模板）→ 初始化。之后在「插件 → 已安装」可看到并可停用/启用两包。
- 打开会话后右上角「会话面板」开关（默认展开）显示环境、记忆、知识库三节；知识库右栏选择绑定项目/选取资料，点「打开知识库」跳到主面板对应项目。
- 构建单包：`node_modules/node/bin/node.exe plugins/workbench-memory/scripts/build.mjs`、`node_modules/node/bin/node.exe plugins/workbench-knowledge/scripts/build.mjs`；重打包：`node_modules/node/bin/node.exe scripts/package-plugins.mjs`。

## 6. 验证记录（全部隔离模拟/无真实模型）

| 验证 | 命令/范围 | 结果 | 证据 |
|---|---|---|---|
| 全量离线测试（含新包单测/装配器/业务/记忆） | `node scripts/test-local.mjs` | **195 pass / 0 fail**（11.0s） | `.verify/phase1-final-testlocal.log` |
| 类型检查 + Host 语法 | `npm run typecheck`、`node --check`（两包 src/lib host） | 通过 | 本轮运行输出 |
| 知识库 Host 单测 | `tests/local/workbench-knowledge/*.test.mjs`（6 文件） | **28 pass / 0 fail** | `.verify/phase1-kbhost-tests.log`、`.verify/qa-phase1/final-unit.log` |
| 知识库官方 Host 集成（单装） | `tests/local/workbench-knowledge/official-host.integration.mjs` | **1 pass**（真实 CLI add/卸载、外写→长轮询 163ms、重启持久、卸载 404 且哈希不变） | `.verify/phase1-kb-official.log`、`.verify/qa-phase1/kb-official-host.log` |
| 记忆 Host/配置/静态 | `host-adapter.test.mjs` 3 + `host-config.test.mjs` 4 + `client-static.test.mjs` 4 | **11 pass** | `.verify/qa-phase1/final-unit.log`、`.verify/phase1-mem-official.log` |
| 记忆官方 Host 集成 | `tests/local/workbench-memory-native/official-host.integration.mjs` | **1 pass**（真实 CRUD/提案/重启/卸载保数据） | `.verify/phase1-mem-official.log` |
| 双包官方矩阵 | `tests/local/workbench-first-phase/official-host-dual.integration.mjs` | **1 pass**（A→B、B→A、合装、停用启用、移除再加入任一另一包仍工作、不删用户数据；`host.lock` 属临时协调元数据不计入字节对比） | `.verify/qa-phase1/first-phase-dual-official.log` |
| 知识库单装浏览器 E2E | `tests/local/workbench-knowledge/browser-e2e.mjs`（headless Chrome） | **13/13**（UI 配根 11 目录零覆盖、项目 8 子目录、编辑/CAS/交付/总控台打开、外写总控台 1217ms / 草稿提示 834ms / 已开搜索 823ms、Skill r1→r2→invalid 保留 r2→修复 r3 且脚本未执行、820px、暗色、0 错误） | `.verify/qa-phase1/kb-browser.log`、`.verify/qa-phase1/kb-browser/` |
| 记忆单装浏览器 E2E | `tests/local/workbench-memory-native/browser-e2e.mjs` | **12/12**（真实 Host，UI 新建/搜索/历史/改作用域/提案接受拒绝/traces/窄屏，0 错误） | `.verify/qa-phase1/memory-browser.log` |
| 双装浏览器 E2E | `tests/local/workbench-first-phase/browser-e2e.mjs` | **11/11**：两入口恰一次且不自动选中、真实会话右栏 `["environment","no996.memory.summary","no996.knowledge.summary"]`、绑定项目/下一步/交付正确、外写右栏刷新 2274ms、intent 定位绑定项目、820px 与暗色两面板、0 page/console error | `.verify/qa-phase1/first-phase-browser.log`、`.verify/qa-phase1/first-phase-browser/`（11 张截图） |
| Lead 独立双包真实浏览器探针 | `.verify/phase1/dual-probe.mjs`（最终构建后重跑） | 通过：两入口、三节右栏、外部改 README 后右栏 **~1.1s** 刷新、记忆/知识库主面板真实渲染、官方已安装列表同时出现两卡（含自绘图标/描述/开关）、0 错误 | `.verify/phase1/dual-probe-final.log`、`.verify/phase1/dual-*.png` |
| Lead 记忆单装右栏探针 | `.verify/phase1/seed-session-probe.mjs` | 通过：`[data-session-panel-section]` 含 environment + `no996.memory.summary`，真实右栏内容渲染，0 错误 | `.verify/phase1/dual-probe.log` 前身、`probe-03-panel.png` |
| Lead 打包 tgz 安装验证 | `.verify/phase1/tgz-install-check.mjs` | 两个 `.tgz` 在全新临时 `DSH_HOME` 经官方 CLI 安装成功、profile bundles 含两包、官方 Host 启动、两插件 `/meta` 200 | 本轮输出 `{"ok":true,...}` |
| 打包脚本 | `node scripts/package-plugins.mjs` | 成功；产物扫描确认无源码绝对路径、无 sourcemap | `.verify/phase1-package.log`、`dist/phase1/SHA256SUMS.txt` |

**T8 时间指标实测**：外写项目 README → 长轮询约 0.16–0.4s，右栏 UI 约 1.1–2.3s；总控台 1.2s、草稿提示 0.83s、已展开搜索 0.82s；全部 < 5s。**T9 实测**：Skill r1 → 改资源 r2 → 无效 SKILL.md 保留 r2 并报错 → 修复 r3；未执行脚本、未联网、未安装启用。

> 复验备注：最终产物（2026-12-19 15:32，`lib/host.js`/`lib/client.js` SHA-256 与 QA `final-artifact-hashes.txt`、`dist/phase1/SHA256SUMS.txt` 一致）上全量 `test:local` 最终重跑 195/195 通过。并行执行其他测试时，既有 `tests/local/spaces/space-manager.test.ts` 的 TTL 定时用例曾一次超时（期望 `stopped` 实际 `draining`）；该文件单独重跑 11/11、全量重跑 195/195 通过，属既有测试的调度时序敏感，与本次插件改动无关，建议 CI 避免并发抢 CPU。

## 7. 未验 / M2 缺口（不是已完成项）

1. **每轮自动召回 / 上下文注入 / 输入区记忆开关与依据 / 自动摘记 / 绘图回执 / 自动归集与撤权联动**：M2，未实施。当前记忆面板与右栏只读真实引擎历史记录并明确标注“自动召回未接入”；知识库只提供 `session/binding` 与 `inbox/offer` 扩展点。
2. **Skill 远程订阅、完整性校验、隔离暂存、差异展示、回滚换版（T10）**：未实施，插件不联网、不执行脚本。
3. **真实 DSH 桌面安装器实机**：未验证桌面壳冷装（本机为 Web 端官方 Host + Chrome headless 真实浏览器）；工作台默认装配路径已通过 adapter 真实 CLI 测试与浏览器验证，但未做独立桌面壳安装包验收。
4. **真实模型/真实用户数据/真实 MyBrain**：按约束未触碰；`browser-e2e` 使用种子服务与临时数据根，未消耗模型额度。
5. **多进程同时首次初始化同一 HOME / 两个真实 DSH 进程同时写同一知识库根**：同进程双实例、死进程陈旧锁接管、UI 停用启用与矩阵已测；跨进程压力竞态未压测（官方 CLI profile 锁兜底）。
6. **其他浏览器/系统**：仅 Chrome headless + Windows + Node 24.22.3 + DSH 0.3.0-rc.4；暗色/820px 已截图验证两面板与右栏，未测移动端或 Firefox/Safari。
7. **大型 Skill 资源 >8MiB**：使用 size+mtime 清单摘要而非全内容哈希；FTS/Embedding/图谱/书架/跨设备同步不在本期。
8. **工作台 e2e-spaces 全量脚本**：`tests/local/workbench-app/e2e-spaces.mjs` 选择器已由 bundle-dev 更新为「记忆」，未在本轮完整重跑（会写 `.verify/lead-p1/e2e-spaces`）；建议下一阶段单独复验。

## 8. 代码改动清单（未提交）

- 新增：`plugins/workbench-knowledge/**`（Host/Client/构建/README/图标/locale）、`plugins/workbench-memory/{icon.svg,locale/}`、`server/workbench-app/bundle-registration.ts`、`tests/local/workbench-knowledge/**`、`tests/local/workbench-first-phase/**`、`tests/local/workbench-memory-native/{client-static,host-config}.test.mjs`、`scripts/package-plugins.mjs`、`docs/phase1-memory-knowledge-handoff.md`、`dist/phase1/**`（未跟踪交付）。
- 修改：`plugins/workbench-memory/{src,lib,README.md,package.json}`、`server/workbench-app/{adapter.ts,index.ts}`、`server/business/system-overview.ts`、`tests/local/workbench-app/{adapter.test.ts,e2e-spaces.mjs,bundle-registration.test.ts}`、`tests/local/workbench-memory-native/browser-e2e.mjs`、`README.md`。
- 未改：DSH 核心/`node_modules` 安装产物、`server/brain`、`server/memory-engine`、`shared/`、`plugins/workbench-brand/`、`plugins/workbench-views/`、`plugins/workbench-business/src/`；未 commit/push/发布。

## 9. 建议的下一阶段（M2 入口）

1. 以官方 `agent/created`、`system-prompt/assemble`、`session/event` 事件做最小探针（隔离 HOME + 可观察测试模型，不真实付费），确认 rc.4 每轮装配/撤回/完成时序；沿用实施书 §6 的“准备与提交拆分、只归 A 注入、只在有证据时标记、完成后幂等回顾”。
2. 先接“只读召回预览 → 单一上下文块注入 → 暂停本轮/撤权 → 回顾摘记”最小闭环，再开放“归集到知识库”写 03 待确认与来源版本复核联动；保持两包可选依赖、默认关闭未验证链。
3. Skill 订阅按 T10 单独立项：授权来源白名单、隔离暂存、完整性/路径校验、人工确认换版、旧版回退；库内版本与 DSH 生效版本分列。
4. 进入后续前先跑 §6 全量回归 + 更新 `docs/desktop-memory-knowledge-plan.md` 台账；提交时仅提交源码/测试/文档，不提交 `dist/`、`.verify/`。
