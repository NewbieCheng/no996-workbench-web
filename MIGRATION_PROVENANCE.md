# 迁移来源与许可

更新：2026-12-17

- **原生 DSH 与订阅插件**：通过 npm 使用 `@deepseek-ai/dsh-sdk-client@0.3.0-rc.3` 和 `dsh-codex-subscription@3.4.0`（来源 [WSL043/dsh-codex-subscription](https://github.com/WSL043/dsh-codex-subscription)）；未修改其源码，不打包账号或凭证。
- **团队首页/海岛演示**：`src/features/home/island/` 改编自 [huxint/dsh-team](https://github.com/huxint/dsh-team)，MIT，保留原许可与演示说明。相关本地图片与字体保留各自许可。
- **UI 参考页面**：依据项目负责人提供的协作副本和分页面 UI 补丁改写为本地 React/CSS 参考页；仅取界面与交互，不迁入旧 Codex/豆包后台、旧登录、真实账号/支付、个人素材或业务存储。页面使用虚构样例与自制本地 SVG。
- **公共组件**：`packages/ui/src/` 是保留下来的本仓 UI 组件子集；随项目依赖独立安装。
- **YAML 解析**：`yaml@2.9.1`（ISC，npm 直接依赖）；仅用于把 `MyBrain/memory/*.md` 的 frontmatter 与 `MyBrain` 元数据按标准 YAML 解析/输出，未修改或打包其源码。浏览器端不加载该库。
- **字体与品牌**：`src/fonts/alibaba-puhuiti.css` 使用 `@pinhai/ali-fonts`；`public/brand/` 与 `public/licenses/` 保留当前界面使用的品牌和许可素材。

除上述来源外，不再保留旧 Web 业务、旧后端、旧视频工程或历史归档。若后续再引入外部素材，需先补齐来源、署名和许可依据。
