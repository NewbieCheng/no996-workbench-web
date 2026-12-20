# 不加班工作台 · 五套团队岗位预设包（no996-workbench-team-presets）

> 本目录由 `scripts/generate-team-presets.mjs` 从 `shared/stage3-contract.ts` 与 `shared/stage3-routing.ts`（29 岗位复用映射）生成，请勿手改。修改模板或映射后重新运行生成脚本，并用 `--check` 校验生成物一致。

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

- 旧 29 个岗位预设 ID 目前全部保留为可读兼容别名（`active-compat-alias`），调用方尚未全部迁移前不删除、不改写历史会话。上述每条 `allowedAgentPresets` 仍只列本模板旧 ID，不把不同模板的委派边界求并集。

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

## 29 岗位到可复用专业预设的映射（迁移规划，机器可核对）

下表由 `shared/stage3-routing.ts` 的 `STAGE3_ROLE_PROFESSIONAL_MAPPINGS` 生成，生成脚本在输出前校验 29/29 覆盖、旧 ID 唯一、能力族与权限边界一致。当前静态 bundle 仍只发布上表 29 个旧 ID 预设；下表是调用方全部改读显式绑定后的收敛目标，不是已经新增的官方预设。

| 模板 | 岗位 | 工位 | 旧预设 ID（兼容） | 能力族 | 目标专业预设 | 决策 | 权限边界 | 说明 |
|---|---|---:|---|---|---|---|---|---|
| `ecommerce-launch` | 总指挥 | 0 | `no996-ecommerce-commander` | commander | `no996-ecommerce-commander` | dedicated | lead-template-delegation | 仅本组委派，保留 dedicated 总指挥预设。 |
| `ecommerce-launch` | 产品策划 | 1 | `no996-ecommerce-product-planning` | product-planning | `no996-pro-product-planning` | reuse | member-no-delegation | 复用产品策划专业预设，方法经业务模式/Skill 选择。 |
| `ecommerce-launch` | 视觉统筹 | 2 | `no996-ecommerce-visual-direction` | visual-design | `no996-pro-visual-design` | reuse | member-no-delegation | 复用视觉设计专业预设；不自动获得委派权。 |
| `ecommerce-launch` | 卖点文案 | 3 | `no996-ecommerce-copywriting` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设。 |
| `ecommerce-launch` | 详情编排 | 4 | `no996-ecommerce-detail-layout` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设，图片任务另走视觉能力。 |
| `ecommerce-launch` | 产品摄影 | 5 | `no996-ecommerce-product-photography` | visual-design | `no996-pro-visual-design` | reuse | member-no-delegation | 复用视觉设计专业预设；图像工具须空间授权。 |
| `ecommerce-launch` | 海报设计 | 6 | `no996-ecommerce-poster-design` | visual-design | `no996-pro-visual-design` | reuse | member-no-delegation | 复用视觉设计专业预设；无图不得虚构复刻。 |
| `selfmedia-ops` | 内容主编 | 0 | `no996-selfmedia-chief-editor` | commander | `no996-selfmedia-chief-editor` | dedicated | lead-template-delegation | 仅本组委派，保留 dedicated 负责人预设。 |
| `selfmedia-ops` | 选题与标题 | 1 | `no996-selfmedia-topic-title` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设，标题走独立 Skill。 |
| `selfmedia-ops` | 图文编辑 | 2 | `no996-selfmedia-article-editor` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设。 |
| `selfmedia-ops` | 短视频脚本 | 3 | `no996-selfmedia-shortvideo-script` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设，仅出文字脚本。 |
| `audience-insight` | 策略负责人 | 0 | `no996-audience-strategy-lead` | commander | `no996-audience-strategy-lead` | dedicated | lead-template-delegation | 仅本组委派，保留 dedicated 负责人预设。 |
| `audience-insight` | 人群研究 | 1 | `no996-audience-audience-research` | product-planning | `no996-pro-product-planning` | reuse | member-no-delegation | 复用产品策划专业预设，受众研究走业务模式。 |
| `audience-insight` | 产品研究 | 2 | `no996-audience-product-research` | product-planning | `no996-pro-product-planning` | reuse | member-no-delegation | 复用产品策划专业预设。 |
| `audience-insight` | 渠道策划 | 3 | `no996-audience-channel-planning` | product-planning | `no996-pro-product-planning` | reuse | member-no-delegation | 复用产品策划专业预设；不执行投放。 |
| `audience-insight` | 创意验证 | 4 | `no996-audience-creative-validation` | product-planning | `no996-pro-product-planning` | reuse | member-no-delegation | 复用产品策划专业预设；不替代独立审核。 |
| `brand-delivery` | 总指挥 | 0 | `no996-brand-commander` | commander | `no996-brand-commander` | dedicated | lead-template-delegation | 仅本组委派且包含独立审核岗，保留 dedicated 总指挥预设。 |
| `brand-delivery` | 内容主管 | 1 | `no996-brand-content-supervisor` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设，无额外委派权。 |
| `brand-delivery` | 设计主管 | 2 | `no996-brand-design-supervisor` | visual-design | `no996-pro-visual-design` | reuse | member-no-delegation | 复用视觉设计专业预设，无额外委派权。 |
| `brand-delivery` | 文案岗 | 3 | `no996-brand-copywriter` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设；双成员实验使用旧 ID，旧 ID 仍可读。 |
| `brand-delivery` | 详情页岗 | 4 | `no996-brand-detail-page` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设。 |
| `brand-delivery` | 主视觉岗 | 5 | `no996-brand-key-visual` | visual-design | `no996-pro-visual-design` | reuse | member-no-delegation | 复用视觉设计专业预设；图像工具须空间授权。 |
| `brand-delivery` | 独立审核岗 | 6 | `no996-brand-independent-reviewer` | independent-review | `no996-brand-independent-reviewer` | dedicated | independent-review-readonly | 独立审核必须与作者隔离，保留专用预设与只读边界。 |
| `content-review` | 运营负责人 | 0 | `no996-review-ops-lead` | commander | `no996-review-ops-lead` | dedicated | lead-template-delegation | 仅本组委派，保留 dedicated 负责人预设。 |
| `content-review` | 数据分析岗 | 1 | `no996-review-data-analyst` | analysis | `no996-pro-analysis` | hold | member-no-delegation | 数据工具与权限边界未核对；暂保留旧 ID no996-review-data-analyst，不合并、不启用候选预设。 |
| `content-review` | 用户反馈岗 | 2 | `no996-review-user-feedback` | analysis | `no996-pro-analysis` | hold | member-no-delegation | 数据范围与权限边界未核对；暂保留旧 ID no996-review-user-feedback，不合并、不启用候选预设。 |
| `content-review` | 选题编辑 | 3 | `no996-review-topic-editor` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设。 |
| `content-review` | 公众号编辑 | 4 | `no996-review-wechat-editor` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设，公众号长文走独立 Skill。 |
| `content-review` | 朋友圈编辑 | 5 | `no996-review-moments-editor` | content-creation | `no996-pro-content-creation` | reuse | member-no-delegation | 复用内容创作专业预设，朋友圈走独立 Skill。 |

### 目标专业预设目录（存在理由与权限边界）

| 目标预设 ID | 名称 | 能力族 | 状态 | 共享范围 | 权限边界 | 存在理由 |
|---|---|---|---|---|---|---|
| `no996-ecommerce-commander` | 总指挥（电商上新公司专用） | commander | static-verified | dedicated | lead-template-delegation | 总指挥只允许派发电商上新模板的岗位；保留专用预设以固定 allowedAgentPresets，不与其它模板合并。 |
| `no996-selfmedia-chief-editor` | 内容主编（自媒体运营组专用） | commander | static-verified | dedicated | lead-template-delegation | 自媒体运营组只有 3 个可委派岗位；保留专用预设，避免合并后扩大委派范围。 |
| `no996-audience-strategy-lead` | 策略负责人（人群洞察与投放策划组专用） | commander | static-verified | dedicated | lead-template-delegation | 策略负责人只委派本组 4 个岗位；保留专用预设，不把其它模板的委派边界并入。 |
| `no996-brand-commander` | 总指挥（品牌整案交付组专用） | commander | static-verified | dedicated | lead-template-delegation | 品牌整案交付组的委派含独立审核岗位；保留专用预设与原有 allowedAgentPresets。 |
| `no996-review-ops-lead` | 运营负责人（社媒内容复盘组专用） | commander | static-verified | dedicated | lead-template-delegation | 复盘组委派包含两个待核对工具权限的分析岗位；保留专用预设，不将分析能力并给其它负责人。 |
| `no996-pro-product-planning` | 产品策划（专业预设） | product-planning | static-verified | shared | member-no-delegation | 电商与人群洞察的 5 个策划岗位都只做定位/研究/证据整理，无 subagent 权限；通过业务模式与 Skill 区分方法。 |
| `no996-pro-content-creation` | 内容创作（专业预设） | content-creation | static-verified | shared | member-no-delegation | 文案、标题、脚本、图文与社交内容共享同一内容创作能力，权限配置一致，均无委派权；页面用不同 Skill 分流。 |
| `no996-pro-visual-design` | 视觉设计（专业预设） | visual-design | static-verified | shared | member-no-delegation | 视觉统筹/摄影/海报/主视觉共享视觉能力，权限配置一致；图片工具仍须当前空间另行授权，无回执不得写成生图完成。 |
| `no996-brand-independent-reviewer` | 独立审核岗（品牌整案交付组专用） | independent-review | static-verified | dedicated | independent-review-readonly | 独立审核必须与作者隔离且不得自审；只此一岗使用，保留专用预设与只读审核边界。 |
| `no996-pro-analysis` | 运营分析候选（待核对工具权限） | analysis | candidate-unverified | pending | member-no-delegation | 数据分析岗与用户反馈岗所需数据工具/范围尚未核对；未验证前不启用、不合并，继续保留各自旧预设 ID。 |

收敛口径：5 个负责人与 1 个品牌独立审核岗因委派/审核隔离保留专用旧 ID；内容创作、产品策划、视觉设计 3 族分别复用 3 个新专业预设；数据分析岗与用户反馈岗因数据工具/权限尚未核对继续 hold，保留 2 个旧 ID。迁移完成后的活动预设数为 11（3 个共享专业预设 + 6 个专用旧 ID + 2 个待核对保留旧 ID）；若分析能力核对后合并，可降至 10。页面与业务模式不新增预设。

### 缺失 Skill（未接入真实注册核验）

| 页面 | 业务模式 | 目标专业预设 | 旧预设兼容别名 | 候选方法 | 真实 Skill ID | 状态 | 缺失时行为 |
|---|---|---|---|---|---|---|---|
| `titles` | title-candidates | `no996-pro-content-creation` | `no996-brand-copywriter` | 爆款标题候选 | 未核验 | missing-unverified | 未在当前空间核对真实注册 Skill ID 与输入契约；缺失时保存草稿并明确提示，不拼接提示词冒充执行。 |
| `moments` | moments-draft | `no996-pro-content-creation` | `no996-brand-copywriter` | 朋友圈草稿 | 未核验 | missing-unverified | 与标题共用内容创作预设但必须调用不同方法；真实 Skill 未接入前不显示已生成。 |

以上为标题与朋友圈第一对样板；真实 Skill 注册标识与输入契约必须在当前空间隔离核验后写入，未核验前只能保存草稿并明确提示，不能以拼接提示词或文字冒充执行/生图结果。

## 重新生成与校验

```sh
node scripts/generate-team-presets.mjs            # 重新生成（内容不变时不改动文件）
node scripts/generate-team-presets.mjs --check    # 只校验，不写文件；不一致时退出码非 0
```

生成脚本读取 `shared/stage3-contract.ts` 与 `shared/stage3-routing.ts`，先校验 29/29 映射与委派边界，再输出本目录的 `package.json`、`index.js`、`cordis.patch.yml`、`README.md`，内容完全确定、可重复。

