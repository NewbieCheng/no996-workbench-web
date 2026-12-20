# @no996/workbench-brand

不加班 AI 工作台的官方 DSH Web 品牌与首页插件。它只扩展浏览器呈现层，不新增 Host 服务、路由、模型调用或聊天状态。

## 身份与版本

| 项 | 值 |
|---|---|
| 包名 | `@no996/workbench-brand` |
| 版本 | `0.1.0`（私有包，仅本地装配） |
| DSH 目标 | `0.3.0-rc.4`（`engines.dsh: >=0.3.0-rc.4 <0.4.0-0`） |
| Cordis | `@deepseek-ai/cordis ~4.2.1`（peer；Client 仅使用共享 `react` / `react/jsx-runtime`） |
| Host 入口 | `src/index.js`（空 `apply`，无外部依赖） |
| Client 入口 | `lib/client.js`（esbuild 打包，`window.__ModuleLoader__.load` 包装） |
| 组合层 | `cordis.patch.yml`：`insert` 行 `id: workbench-brand` / `name: '@no996/workbench-brand'` |

## 扩展点与替换范围

全部通过 rc.4 官方公开契约接入，无 root 替换、无官方源码改动、无全局 CSS 覆盖：

| 位置 | 类型 | 行为 |
|---|---|---|
| `sidebar.brand.mark`、`sidebar.brand.name` | single（**有意遮蔽**） | 以 `priority: -10` 遮蔽官方品牌（官方优先级 0，低优先级渲染）。显示暖橙色“日落/下班”标识、中文名「不加班」与「AI 工作台」标签。插件卸载后官方鲸鱼标识与名称自动恢复。 |
| `sidebar.panellist` | list（追加） | `id: no996.workbench`，`order: -10`，标签「首页」，内含同款暖橙面板图标。 |
| `main` | keyed（新 key） | `key: no996.workbench`，与侧栏入口同 key；第 06 步起渲染真实首页：五套组织架构预览/采用、平面指挥、3D 工位（首版 Tideline 小岛移植）、工作群三视图共享岗位选中与绑定原生主会话，右侧岗位详情。未连接官方 Agent Teams 投影时只显示明确的预览或空态；不伪造任务、成员、进度或模型结果。 |
| `conversation.input.right` | list（追加） | 轻量橙色 Logo 按钮（`id: no996-workbench.open`，`order: 900`），点击回到平面指挥面板；不新建会话、不改草稿、不替换输入框。 |
| `settings.section`、`settings.section.icon` | list（追加） | `id: no996-brand` 的「不加班品牌」设置分节：说明品牌层与官方令牌，提供「回到首页」。 |
| `ctx.theme.overrideTokens` | 官方主题层 | 仅覆盖 `--dsw-alias-brand-primary`（亮 `#C44812` / 暗 `#FF8A4C`）与 `--dsw-alias-button-primary-hover`（亮 `#A63A0D` / 暗 `#FFA66E`），卸载时自动撤回。 |
| 自有 `<style data-no996-brand>` | 运行时注入 | 所有选择器限定在 `no996-*` 自有类/属性下；背景、描边、文字、圆角使用 `--dsw-alias-bg-*`、`--dsw-alias-border-*`、`--dsw-alias-label-*`、`--dsw-radius-*` 语义令牌；仅对自有组件在亮/暗下派生暖橙强调色。`ctx.effect` 释放时移除节点。 |

首屏落座：注册 `main` 后在 `panelInfo.activePanelId === null` 时尝试 `ctx.layout.selectPanel('no996.workbench')`，短时重试（30 × 100ms）并在用户首次指针/键盘操作时取消，不抢用户已选中的官方面板（如插件管理）或已打开的会话。`document.title` 仅在平面指挥面板挂载期间由组件维持为「不加班 AI 工作台」，卸载时恢复。

原生能力保持：不改 `root` / `sidebar` / `main.conversation` / `conversation.composer.bar` / 设置外壳，不调用 `toggleSidebar`，不修改官方 CSS、类名或 `:root` 变量。原生侧栏工作区、会话列表、左下角 `更多 → 设置`、新建会话、对话、输入框、权限审批和插件管理仍由官方包提供。官方静态 `index.html` 的 `<title>` 由官方外壳管理；运行时标题只在本面板挂载期间维持。

## 构建

仓库根目录已有 `esbuild 0.25.12`，插件脚本会沿 Node 模块解析向上找到它，无需在插件内单独安装依赖：

```sh
# 在仓库根目录
node plugins/workbench-brand/scripts/build-client.mjs
# 或
npm --prefix plugins/workbench-brand run build

# 静态自检（不联网、不启动 DSH）
node plugins/workbench-brand/scripts/check-package.mjs
```

产物：`plugins/workbench-brand/lib/client.js`（CJS + `window.__ModuleLoader__.load({ id, factory })`，external 共享表：`react`、`react-dom`、`react/jsx-runtime`、`@deepseek-ai/cordis`、`@deepseek-ai/dsh-client-*` 基线模块）与 `lib/client.js.map`。

## 在隔离环境验证加载（`--patch` overlay）

`--patch` 相对启动时 cwd 解析，正式启动器建议传**绝对路径**；全局 `--patch` 必须放在 `--profile web` 之前。`--patch` 行可直接指向 `src/index.js` 绝对路径，Loader 会从最近的 `package.json` 找到 `dsh.client` 并提供 `./client`（无需 npm link）。下面的 overlay 文件只放在临时验证目录，不写进仓库或用户环境：

```yaml
# .verify/p1-brand/overlay.yml（示例，路径按实际工作区替换；不要提交）
- insert:
    - id: workbench-brand-dev
      name: '/absolute/path/to/plugins/workbench-brand/src/index.js'
```

```sh
DSH_HOME=/tmp/no996-brand-home \
  node node_modules/@deepseek-ai/dsh/lib/bin.js \
  --patch /absolute/path/to/config.patch.yml \
  --patch /absolute/path/to/overlay.yml \
  --profile web --no-open --host 127.0.0.1 --port 0
```

其中 `config.patch.yml` 是 L0 官方配置层（由启动器统一维护），用于关闭预览版说明与首次模型引导：

```yaml
- id: ui-settings-models
  config:
    credentialOnboarding: false
- id: ui-settings-general
  config:
    welcomeNoticeVersion: '2026-09-28.1'
```

正式装配（启动器负责）：

1. 把本包作为 profile bundle 安装到目标临时/正式 `DSH_HOME`：
   `DSH_HOME=<home> node node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <本目录或本地 tgz 绝对路径>`。
2. 确认 profile 的 `dsh.profile.bundles` 含 `@no996/workbench-brand`，或由启动器 overlay 以绝对路径插入同等 `insert` 行（用于开发/验证临时 HOME）。
3. 启动器固定传入 L0 配置 overlay；不要修改真实 `~/.dsh` 或官方安装包。
4. 升级/更换 DSH 版本前先停用本插件验证原生恢复；本包仅对 `0.3.0-rc.4` 实测。

## 停用与回退

- **运行时停用**：在官方「插件管理」页停用 `@no996/workbench-brand`（或由启动器从 profile 层移除）。Client 卸载会依次释放所有 `ctx.slots.inject` 注册、`ctx.theme.overrideTokens` 主题层、`<style data-no996-brand>` 节点与落座定时器；官方 `sidebar.brand.*` 占用者、官方首页与默认面板立即恢复，无需重启或清数据。
- **移除 bundle**：`node node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web remove @no996/workbench-brand`，并从 profile 的 `dsh.profile.bundles` 移除该包名（或删除临时 overlay 行）。不删除任何会话或用户数据。
- **回退**：停用或移除本插件即可，官方原生 Web 的对话、设置、插件管理不受影响。本插件不写 Host 数据。

## 验证证据（脱敏）

本地自检（不启动 DSH、不联网）：

```sh
node --test tests/local/workbench-brand/brand.test.mjs
node plugins/workbench-brand/scripts/check-package.mjs
```

真机实测（2026-12-19，官方 DSH Web `0.3.0-rc.4`，Chrome headless，隔离临时 `DSH_HOME`，port 0，未发送消息/未调用模型）：

- `.verify/p1-brand/full-verify.log`、`full/verification-summary.json`：32 项检查全部通过。覆盖全新启动直达平面指挥（无预览版弹窗）、`document.title` 维持、侧栏品牌替换、运行时 `<style data-no996-brand>` 单一注入、浅色/深色令牌、侧栏收起仍显示 Logo、原生对话/输入框/模型与发送控件、草稿切面板保留、官方设置弹窗与「不加班品牌」分节、900px/390px 无横向溢出。
- 停用/启用：在官方插件管理页点击「启用 @no996/workbench-brand」开关后，运行时样式节点、侧栏品牌/入口、输入区按钮、主题覆盖全部移除，官方 deepseek HARNESS 品牌与默认主题即时恢复；重新启用后品牌、主题层与侧栏入口恢复，且不会抢占已打开的官方插件面板（通过侧栏入口返回平面指挥）。
- `.verify/p1-brand/overlay-verify.log`、`overlay/overlay-summary.json`：在未安装本包的另一个全新临时 HOME 中，用 `--patch config.patch.yml --patch overlay.yml`（行 `name` 指向 `src/index.js` 绝对路径）成功加载 bundle 与 client，首页与侧栏入口真实显示。
- 截图证据：`full/01-home-light.png`、`02-home-collapsed-rail.png`、`03-native-conversation.png`、`04-settings-brand-light.png`、`05-settings-brand-dark.png`、`06-home-dark.png`、`07-home-dark-900.png`、`08-home-dark-390.png`、`09-plugins-enabled.png`、`10-plugins-disabled-native-restored.png`、`11-home-reenabled.png`、`overlay/home-overlay-light.png`。
- 启动日志中的 URL 与 token 均已脱敏；验证临时 home 在取证后清理，不包含任何真实用户 profile 或模型凭据。
