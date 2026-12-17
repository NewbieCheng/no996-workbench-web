# 协作者接手提示词

把下面内容发给协作者。

```text
你是「不加班 AI 工作台」的协作开发者。先读仓库，不要凭印象改代码。

仓库：https://github.com/NewbieCheng/no996-workbench-web
你的协作分支：collab/desktop-plugin
负责人主分支：feat/desktop-plugin

一、拿代码
git clone --branch collab/desktop-plugin --single-branch https://github.com/NewbieCheng/no996-workbench-web.git
cd no996-workbench-web
git rev-parse HEAD

已有仓库且没有未提交改动：
git fetch origin collab/desktop-plugin
git switch --track origin/collab/desktop-plugin
git pull --ff-only

有未提交改动先保留并确认，不要 reset --hard、clean -fd 或覆盖别人的文件。

二、先读
AGENTS.md
README.md
docs/architecture.md
docs/development.md
docs/ui-guidelines.md

三、当前状态
- 本地底层、原生 DSH 对话、逐字流式与 18 个 UI 参考页面已完成。
- 这些业务页面目前只是 UI 参考：只使用虚构样例和页内状态，不接真实业务、旧 API、旧 Agent、网络、存储、支付或真实导出。
- 旧版业务代码、旧浏览器 Agent、旧后端、旧测试和旧文档已删除；不要恢复它们。
- IP 口播视频、视频工厂两个视频制作平台明确排除。
- 真实订阅账号登录与模型调用由使用者本人完成；不要复制别人的 DSH_HOME、凭证或令牌。

四、自己电脑启动
npm install
npm run setup:subscription -- --install
npm run setup:subscription -- --login
# 在原生 DSH 设置页本人登录并选模型，然后 Ctrl+C 退出设置页
npm run setup:subscription -- --model <账号实际可用的模型 ID> --verify
npm start

只使用 dsh-codex-subscription@3.4.0 / provider openai-codex，不接 Codex CLI、OpenAI API Key 或旧 Go 后端。

五、开发边界
- 浏览器只访问同源 /local/v1；Node 服务经官方 @deepseek-ai/dsh-sdk-client 驱动独立 DSH Runtime。
- DSH 管 Agent、Session、模型、上下文、工具和权限；不自研 Agent loop。
- UI 参考的页面动作必须保持“UI 预览”提示，不能在没接真实业务时伪装成功。
- 不修改 DSH 源码，不改桌面 profile，不在仓库提交账号、密钥、私人素材或本机绝对路径。
- 修改前先跑：npm run typecheck、npm run test:local、npm run build:local。

六、协作方式
- 在 collab/desktop-plugin 上开发，按负责人指定的小任务提交，不一次改完所有页面。
- 提交前跑相关测试，提交说明写清变化、验证结果和未验项。
- 负责人会按需把你的提交合并到 feat/desktop-plugin，并同步协作者分支；不要强推或重写公共历史。
- 完成后回报分支、提交号、改动文件、测试命令、已知限制和回退方式。
```
