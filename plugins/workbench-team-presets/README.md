# 不加班 · 团队预设

由 `shared/team-presets.ts` 生成。只声明原生预设，不会自动启动模型、发送消息或派工。

- 团队主管（`no996-team-lead`）：拆解需求，调度原生团队，汇总交付。
- 文本创作（`no996-text`）：按业务要求完成标题、正文、脚本或策划。
- 图片生成（`no996-image`）：根据参考素材和画面要求制作或修改图片。
- 独立审核（`no996-review`）：对照需求检查图文成果并给出返工意见。
- 总参谋（`no996-advisor`）：分析目标、制定验收标准、汇总各部门成果。
- 调度员（`no996-dispatcher`）：拆解跨部门工作、梳理依赖、跟进阻塞。
- 商务部（`no996-business`）：客户简报、商务合作与渠道提案。
- 产品运营部（`no996-product-ops`）：产品定位、卖点提炼与用户画像。

## 部门与真实 Skill 映射

- **商务部**（预设 `no996-business`）：`no996-dept-business-brief`、`no996-studio-material-organize`
- **内容部**（预设 `no996-text`）：`no996-studio-wechat-article-generate`、`no996-studio-xiaohongshu-generate`、`no996-studio-moments-day`、`no996-studio-viral-titles`
- **视觉设计部**（预设 `no996-image`）：`no996-studio-posters-plan`、`no996-studio-poster-remake-plan`、`no996-studio-product-images-plan`、`no996-studio-detail-page-plan`
- **视频制作部**（预设 `openfilm-video-editing`）：`no996-studio-video-script`、`no996-studio-live-script`、`no996-studio-voice-rewrite`
- **产品运营部**（预设 `no996-product-ops`）：`no996-studio-product-positioning`、`no996-studio-product-selling-points`、`no996-studio-persona-intro`
- **法务审核部**（预设 `no996-review`）：`no996-dept-legal-compliance`、`no996-studio-review-draft`

仅主管声明 `subagent`，白名单包含上述非主管预设及外部 `openfilm-video-editing`。脚本、直播稿和配音由 `no996-text`（video-script）处理，剪辑和成片才调用外部预设。

共享任务随根会话开启 Team；内置部门 Skill 由本插件 `index.js` 注册，Studio Skill 由业务插件提供，实际工具和权限取决于当前 Host 及授权。

**升级注意**：2.0 不注册旧 29 个岗位 ID，也不迁移历史。仍需续用旧预设的空间应保留 1.x；确认兼容和回退方案后再升级。

仓库根目录运行 `node scripts/generate-team-presets.mjs` 生成，追加 `--check` 只校验。
每个空间授权后使用各自的 `DSH_HOME` 登记：`dsh plugin --profile web add ./plugins/workbench-team-presets`，然后重启目标 Host。`./` 前缀不能省略。
