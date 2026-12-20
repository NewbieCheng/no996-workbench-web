# 不加班 · 团队预设

由 `shared/team-presets.ts` 生成。只声明原生预设，不会自动启动模型、发送消息或派工。

- 团队主管（`no996-team-lead`）：拆解需求，调度原生团队，汇总交付。
- 文本创作（`no996-text`）：按业务要求完成标题、正文、脚本或策划。
- 图片生成（`no996-image`）：根据参考素材和画面要求制作或修改图片。
- 独立审核（`no996-review`）：对照需求检查图文成果并给出返工意见。

仅主管声明 `subagent`，白名单只含另外三个预设。共享任务随根会话开启 Team；工具和 Skill 取决于当前 Host 及授权，预设说明不授予权限。

**升级注意**：2.0 不注册旧 29 个岗位 ID，也不迁移历史。仍需续用旧预设的空间应保留 1.x；确认兼容和回退方案后再升级。

仓库根目录运行 `node scripts/generate-team-presets.mjs` 生成，追加 `--check` 只校验。
每个空间授权后使用各自的 `DSH_HOME` 登记：`dsh plugin --profile web add ./plugins/workbench-team-presets`，然后重启目标 Host。`./` 前缀不能省略。
