# 不加班工作台 · 五套团队岗位预设包（no996-workbench-team-presets）

> 本目录由 `scripts/generate-team-presets.mjs` 从 `shared/stage3-contract.ts` 生成，请勿手改。修改模板后重新运行生成脚本，并用 `--check` 校验生成物一致。

这是一个官方 DSH 静态声明式 bundle：通过官方 `insert` 声明 5 套组织模板的 29 个 `@deepseek-ai/dsh-agent-preset` 岗位预设。`index.js` 是惰性 Host 入口，不注册服务、不读写文件、不发网络请求。安装、采用或预览都不会自动启动模型、发送消息或派工。

## 每个空间安装 / 升级

采用团队前，由空间启动器用该空间自己的 `DSH_HOME` 执行官方 CLI，把本包登记到 `web` profile，然后重启（或按官方流程刷新）该空间的官方 Host：

```sh
dsh plugin --profile web add ./plugins/workbench-team-presets
```

- 上面是仓库根目录下的相对路径；在别处调用时把 `./plugins/workbench-team-presets` 换成该包所在目录即可，本包不记录任何机器绝对路径。
- `./` 前缀不能省略：官方 CLI 通过 pnpm 登记本地目录，省略 `./` 会被当作 git 仓库地址而解析失败。

- 升级：更新本包后对同一个空间执行同一 `add` 命令并重启该空间官方 Host。每个空间分别登记，不共享可写 `DSH_HOME`。
- 安装只让官方注册表可列出/读取这些预设；在工作台显式采用模板、确认所需岗位并开始任务前，不会发生任何模型调用或费用。

## 权限与结构边界

- 全部岗位只有 `persona`（`@deepseek-ai/dsh-persona`）与已验证的 `tool-subagent-control`（`@deepseek-ai/dsh-tool-subagent-control`，`interrupt: false`）。
- 仅总指挥/负责人（`lead: true`）额外声明 `tool-subagent`（`@deepseek-ai/dsh-tool-subagent`，`provider: spawn`，`toolName: subagent`）；其 `allowedAgentPresets` 只列本模板除自己外的全部岗位预设。
- 预设不自动给模型密钥、网络、发布、支付或图像工具权限；需要图像能力的岗位仍须在当前空间另行授权官方图像工具，没有真实回执与附件时标注「待配图」，不得把文字或样张当图片交付。
- 独立审核岗只出现在品牌整案交付组，只读核对，不是作者也不被任何作者依赖；`kind: return` 的退回边是显式返工路径，不是自动循环。审核通过后交老板复核，不等于自动发布或批准工具权限。

## 模板与 29 个岗位预设

| 模板 ID | 模板 | 版本 | 岗位数 | 岗位 | 预设 ID | 工位 | 角色 |
|---|---|---|---:|---|---|---:|---|
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 总指挥 | `no996-ecommerce-commander` | 0 | 总指挥/负责人 |
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 产品策划 | `no996-ecommerce-product-planning` | 1 | 成员 |
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 视觉统筹 | `no996-ecommerce-visual-direction` | 2 | 成员 |
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 卖点文案 | `no996-ecommerce-copywriting` | 3 | 成员 |
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 详情编排 | `no996-ecommerce-detail-layout` | 4 | 成员 |
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 产品摄影 | `no996-ecommerce-product-photography` | 5 | 成员 |
| `ecommerce-launch` | 电商上新公司 | 1.0.0 | 7 | 海报设计 | `no996-ecommerce-poster-design` | 6 | 成员 |
| `selfmedia-ops` | 自媒体运营组 | 1.0.0 | 4 | 内容主编 | `no996-selfmedia-chief-editor` | 0 | 总指挥/负责人 |
| `selfmedia-ops` | 自媒体运营组 | 1.0.0 | 4 | 选题与标题 | `no996-selfmedia-topic-title` | 1 | 成员 |
| `selfmedia-ops` | 自媒体运营组 | 1.0.0 | 4 | 图文编辑 | `no996-selfmedia-article-editor` | 2 | 成员 |
| `selfmedia-ops` | 自媒体运营组 | 1.0.0 | 4 | 短视频脚本 | `no996-selfmedia-shortvideo-script` | 3 | 成员 |
| `audience-insight` | 人群洞察与投放策划组 | 1.0.0 | 5 | 策略负责人 | `no996-audience-strategy-lead` | 0 | 总指挥/负责人 |
| `audience-insight` | 人群洞察与投放策划组 | 1.0.0 | 5 | 人群研究 | `no996-audience-audience-research` | 1 | 成员 |
| `audience-insight` | 人群洞察与投放策划组 | 1.0.0 | 5 | 产品研究 | `no996-audience-product-research` | 2 | 成员 |
| `audience-insight` | 人群洞察与投放策划组 | 1.0.0 | 5 | 渠道策划 | `no996-audience-channel-planning` | 3 | 成员 |
| `audience-insight` | 人群洞察与投放策划组 | 1.0.0 | 5 | 创意验证 | `no996-audience-creative-validation` | 4 | 成员 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 总指挥 | `no996-brand-commander` | 0 | 总指挥/负责人 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 内容主管 | `no996-brand-content-supervisor` | 1 | 成员 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 设计主管 | `no996-brand-design-supervisor` | 2 | 成员 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 文案岗 | `no996-brand-copywriter` | 3 | 成员 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 详情页岗 | `no996-brand-detail-page` | 4 | 成员 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 主视觉岗 | `no996-brand-key-visual` | 5 | 成员 |
| `brand-delivery` | 品牌整案交付组 | 1.0.0 | 7 | 独立审核岗 | `no996-brand-independent-reviewer` | 6 | 独立审核 |
| `content-review` | 社媒内容复盘组 | 1.0.0 | 6 | 运营负责人 | `no996-review-ops-lead` | 0 | 总指挥/负责人 |
| `content-review` | 社媒内容复盘组 | 1.0.0 | 6 | 数据分析岗 | `no996-review-data-analyst` | 1 | 成员 |
| `content-review` | 社媒内容复盘组 | 1.0.0 | 6 | 用户反馈岗 | `no996-review-user-feedback` | 2 | 成员 |
| `content-review` | 社媒内容复盘组 | 1.0.0 | 6 | 选题编辑 | `no996-review-topic-editor` | 3 | 成员 |
| `content-review` | 社媒内容复盘组 | 1.0.0 | 6 | 公众号编辑 | `no996-review-wechat-editor` | 4 | 成员 |
| `content-review` | 社媒内容复盘组 | 1.0.0 | 6 | 朋友圈编辑 | `no996-review-moments-editor` | 5 | 成员 |

合计：5 套模板、29 个岗位、29 个全局唯一预设 ID；工位号 0..6 对应首版小岛七个 `poses`，未使用的工位为空岗，不生成假成员。

## 重新生成与校验

```sh
node scripts/generate-team-presets.mjs            # 重新生成（内容不变时不改动文件）
node scripts/generate-team-presets.mjs --check    # 只校验，不写文件；不一致时退出码非 0
```

生成脚本只读取 `shared/stage3-contract.ts`，输出本目录的 `package.json`、`index.js`、`cordis.patch.yml`、`README.md`，内容完全确定、可重复。

