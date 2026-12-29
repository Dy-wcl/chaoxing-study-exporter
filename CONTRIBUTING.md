# Contributing Guide（参与贡献指南）

感谢你对 **Chaoxing Study Exporter** 的关注与贡献！欢迎提交 Bug 报告、功能建议与 Pull Request。

## 项目边界与原则

提交 PR 前，请确认你的改动符合以下原则：

1. **严格合规边界**：本项目仅服务于课后/考后复习整理（已完成作业/练习及教师允许查看的考后试卷）。**不接受**任何用于考试进行中抓题、绕过「考后不允许查看」限制、自动答题或刷课的功能 PR。
2. **零依赖 Manifest V3**：保持无构建步骤、无外部 npm 运行时依赖，所有脚本可直接被 Chrome / Edge 作为未打包扩展加载。
3. **本地隐私优先**：禁止添加任何第三方统计上报、遥测或将用户作业/试卷/Cookie 上传到外部服务器的代码。
4. **安全基线不退化**：不要放宽 `background.js` 的域名/私网 IP SSRF 拦截、`parser.js` 的 XSS 清洗或 `frame_bridge.js` / `content.js` 的 `postMessage` 来源校验。

## 贡献流程

`main` 分支已启用保护规则（需审核通过后合并），请按以下流程提交改动：

1. **Fork** 本仓库到你的 GitHub 账号。
2. 克隆你的 Fork 并创建功能/修复分支：
   ```bash
   git clone https://github.com/<your-username>/chaoxing-study-exporter.git
   cd chaoxing-study-exporter
   git checkout -b fix/your-short-topic
   ```
3. 完成修改并在本地完成自检：
   - 对所有 `.js` 文件运行语法检查：`node --check *.js`（Windows PowerShell 可用 `Get-ChildItem *.js | ForEach-Object { node --check $_.FullName }`）。
   - 在 `chrome://extensions/` 重新加载扩展，于学习通页面实测受影响功能与导出格式。
   - 若新增/修改文件或导出能力，请同步更新 `manifest.json`（如需要）、`README.md` 与 `CHANGELOG.md`。
4. 提交清晰的 commit message（推荐 Conventional Commits，例如 `fix: ...`、`feat: ...`、`docs: ...`）并推送到你的 Fork。
5. 向 `Dy-wcl/chaoxing-study-exporter` 的 `main` 分支发起 Pull Request，等待 CI 通过与维护者审核合并。

## 报告问题

请在提交 Issue 时尽量提供：
- 浏览器与版本（Chrome / Edge）及插件版本
- 页面类型（个人空间 / 课程页 / 作业详情 / 已结束可查看考试 / AI实践 / 随堂练习）
- 复现步骤与脱敏后的报错信息或截图（**请勿上传个人账号密码、Cookie 或包含隐私信息的完整页面 HTML**）
