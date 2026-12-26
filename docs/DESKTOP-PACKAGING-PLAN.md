# 不加班工作台｜桌面完整版打包与交接计划

> [返回主计划](WORKBENCH-NEXT-STEP-PLAN.md) · **长期保留，不删除。** 路线变更追加决策，已交付版本保留验收记录。当前：**待实施，尚无桌面打包命令或已验证安装包**。

**交付标准：** 第三方拿到指定版本源码、锁文件和授权资源即可重建。用户只装一个完整包，无需预装 DSH、Node、pnpm、Python、Office、Chrome、FFmpeg，断网首次启动和新建空间也能用本地功能。云端模型、订阅登录和联网生成仍需用户联网授权。

| 顺序 | 原生构建与验收机 | 交付物 | 更新方法 |
|---|---|---|---|
| 1 | Windows 11 x64，普通用户 | `No996Workbench-<版本>-win-x64.exe`，NSIS 完整安装器，非 Web 安装器 | 退出旧版，运行新安装包覆盖安装 |
| 2 | macOS 14+ Apple Silicon，原生 arm64 | `No996Workbench-<版本>-mac-arm64-dev.dmg`，仅开发内测 | 退出旧版，将同名 `.app` 拖到“应用程序”并替换 |

本期只做这两个目标。**electron-builder 只负责打包**，不接 electron-updater、不检查更新、不建更新服务器，不自动发布。无需为打包新增服务端、托盘或环境管理中心。

## D0｜先固定交接输入

- [ ] 交付干净源码快照、提交号、应用版本、[依赖锁](../package-lock.json)和分平台资源清单。基线见 [package.json](../package.json)：Node `24.22.3`、DSH 三包 `0.3.0-rc.4`、剪辑 `0.31.0`、Codex `3.4.0`。实施时锁定 Electron、electron-builder、npm、pnpm、Python 的确切版本，禁止构建时取 latest。
- [ ] 每项资源记录平台/架构、版本、来源或离线归档、SHA-256、目标相对路径、许可证和验证方法。构建机可联网预取，支持从同一清单导入离线缓存；缺件、错架构、校验失败立即停包。交付前核实剪辑 GPL、FFmpeg 构建、字体、模型和素材的再分发义务。

## D1｜先做可搬走的生产目录，再套桌面窗口

1. **分别构建。** 每台原生构建机从干净副本执行 `npm ci`，关闭开发 Inspector 后执行 `npm run build`。禁止跨平台复制依赖目录。按白名单组装 `resources/workbench/`：服务及共享模块、配置、插件产物与清单、Skill、静态资产和生产依赖。保留实际运行时导入的 `.ts`，或预编译并验证所有导入。排除开发预览、监听器、`.local`、凭据、日志、入口票据和用户数据。
2. **保留真实路径。** 以该目录作为 `repoRoot`，按[现有启动约定](../server/native/official-host.ts#L522-L537)显式放入 `node_modules/node/bin/node[.exe]` 和 DSH CLI。Node 当前是开发依赖，不能靠裁剪后碰巧留下。独立 Node、Host、插件、原生库及外部工具全部通过 `extraResources` 放到 ASAR 外；只把桌面壳放进 ASAR。原生模块以实际加载它的 Node 为准，禁止整树按 Electron ABI 重编。
3. **独立启动。** 增加生产入口，直接调用 [startWorkbenchService](../server/workbench-app/index.ts#L59-L145)，传 `port: 0`、固定数据根和运行根；禁用开发模型注入，不走开发启动器、不编译、不打开系统浏览器。保留每空间独立 Host、`DSH_HOME`、官方认证和 WebSocket。先将生产目录移出仓库，在空用户目录下断网启动并创建第二个空间。

### 完整包清单：不能留到用户首次使用时再下载

| 随包资源 | 接入与验证 |
|---|---|
| 独立 Node、pnpm、DSH Web、[八个预装插件](../server/workbench-app/adapter.ts#L35-L51) | 给控制服务及 Host 子进程提供私有工具路径，不改系统 PATH。备齐本地插件目录和离线依赖，用[官方 CLI 登记](../server/workbench-app/bundle-registration.ts#L247-L281)；清空缓存断网验证 3 个覆盖插件和 5 个受管包，不能只看首页。 |
| 独立 Python、numpy、pandas、python-docx、python-pptx、openpyxl、XlsxWriter、Pillow、lxml、PDF 库、LibreOffice Kit、授权中文字体 | 按 DSH `runtime.json` + `dependencies/` 组织资源。Web 配置覆盖层显式启用 `workspace-dependencies`、指定 `source`，并将 `skill-office.pythonEnvironment` 设为 `workspace-dependencies`；仅设置环境变量不够。验证解释器路径、导入、文档渲染和表格重算。 |
| FFmpeg、FFprobe、OpenFilm、剪辑插件所需 Playwright Chromium Headless Shell | 按剪辑插件实际锁定版本准备浏览器，Host 启动前指定 `PLAYWRIGHT_BROWSERS_PATH`；不能用 Electron 内核替代。用本地样片探测、预览并导出。 |
| Sherpa ONNX、SenseVoice 模型和词表、抠图/人脸关键点/人物分割模型及 WASM | 保留 DSH 和剪辑各自所需版本；按插件实际查找目录预置并校验权重。只共享只读公共资源，不共享账号和空间配置。断网实测转写及视觉处理。 |
| sharp、node-pty、koffi、ripgrep、系统辅助程序及配套动态库 | 逐平台实测图片处理、终端、检索、SQLite FTS5。Windows 验证 VC 运行库及 PowerShell；Mac 验证执行权限、动态库与系统授权。系统不允许的能力明确提示，不能关闭沙箱。 |

## D2｜桌面启动、日志与退出

- [ ] Electron 单实例启动独立 Node，先开日志，再启动服务。只监听 `127.0.0.1`；通过父子进程 IPC 传一次性入口，不落盘。窗口仅放行本次控制面和已登记空间来源，开启沙箱与上下文隔离、关闭页面 Node 权限。启动失败显示失败阶段、错误码和“打开日志目录”，不留白屏。
- [ ] **日志必须随首版交付。** 构建日志放产物旁；运行日志放 `<数据根>/logs/`，区分桌面、控制面、Host 和工具。每条记录时间、启动 ID、版本、平台/架构、匿名空间标识、阶段、耗时、错误码及子进程退出码。捕获脱敏后的 stderr、崩溃和异常退出；每类 10 MB 轮转，保留 5 份。禁止记录密钥、Cookie、完整 URL、对话、素材和私人绝对路径。只导出脱敏日志与版本清单，不上传用户目录。
- [ ] 接通[真实任务与审批探针](../server/workbench-app/index.ts#L82-L90)，纳入视频导出；忙碌或状态未知时提示并阻止静默退出。确认退出后调用 `service.close()`，等待所属进程结束。补齐 [Mac 进程身份检查](../server/process-identity.ts#L78-L125)，强退重启不得误杀其他 DSH 或遗留死锁。

## D3｜给打包人员的统一入口与覆盖规则

**以下是待新增脚本的交付约定，不是当前可运行命令。** 构建机安装锁定的 Node/npm；Windows 备 MSVC 构建工具，Mac 备 Xcode 命令行工具。脚本封装 D0–D2、解包目录冒烟、打包与哈希生成，任一步失败返回非零并保留日志。

| 构建机 | 在仓库根执行 | 脚本末步（锁定的本地 electron-builder） |
|---|---|---|
| Windows x64 | `npm ci` → `npm run package:win:x64` | `--win nsis --x64 --publish never` |
| Apple Silicon | `npm ci` → `npm run package:mac:arm64:dev` | `--mac dmg --arm64 --publish never` |

- **Windows：** 固定 `appId`、安装标识和每用户安装范围；不清理 `%LOCALAPPDATA%\No996Workbench`。记录实际签名状态，无证书不承诺消除系统警告。
- **Mac：** 不需要 Apple 开发者证书，不做 Developer ID 签名、公证或上架。内测包采用本地 ad-hoc 签名，非受信发行签名；按锁定版本配置（[v26 示例](https://www.electron.build/v26/docs/features/code-signing/code-signing-mac/)：`mac.identity: "-"`，核对 JIT 和库校验权限）。验证嵌套二进制和最终应用。换另一台 Mac 实测；系统拦截时仅对已确认来源的包按 [Apple 指引](https://support.apple.com/zh-cn/102445)操作，不关闭系统防护。数据沿用 `~/.no996-workbench`。
- **两端覆盖：** 安装目录只读，空间、作品、用户插件和日志独立保存。旧进程未退出则停止覆盖。数据格式变化先停机备份，再按版本迁移；失败停止写入，保留旧包和匹配备份。重启校验本地插件链接，不降级用户自装新版，不重启用户停用项。

## D4｜交付验收：两端分别填写，不以生成安装包代替安装实测

1. **全新机断网**：无开发环境、无缓存，普通用户、中文带空格路径；安装 → 双击 → 新建/切换两空间 → 逐项验证 D1 → 重启回读记忆、知识库与作品。联网授权后另测真实对话和审批。
2. **故障演练**：测试副本移除一个必需组件，确认构建拒绝或启动明确报错，能从日志定位且无敏感信息；强退后可重启，正常退出无所属残留进程。
3. **覆盖安装**：旧版创建合成作品、停用一个插件 → 退出 → 覆盖新版 → 核对空间、会话、记忆、知识库、作品、设置、插件状态和日志；不允许先删用户目录再验收。
4. **回传**：每平台交付安装包、SHA-256、版本/提交号、资源及许可清单、复现命令、脱敏构建与运行日志、验收表。失败写明复现步骤和日志编号；未测不得标通过。

| 平台 | 版本 / 提交 | 干净机及断网 | 故障与日志 | 覆盖安装 | 验收人 / 日期 / 证据 |
|---|---|---|---|---|---|
| Windows x64 | — | 未测 | 未测 | 未测 | — |
| macOS ARM64 内测 | — | 未测 | 未测 | 未测 | — |
