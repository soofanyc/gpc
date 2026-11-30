# 可选下游同步（不在主干）

仅在用户明确要求时执行对应分支；执行前确认主干步骤（`npm test`、`npm run build:offline` 及 `repos/config-panel-controls` 独立提交）均已完成。

## A. 推送 GitHub（触发 GitHub Pages 目录页更新）

1. 检查 `git -C repos/config-panel-controls status -s` 工作区干净、`git -C repos/config-panel-controls log -2 --oneline` 目标提交已就位。
2. 推送主干：`git -C repos/config-panel-controls push origin main`。
3. `.github/workflows/pages.yml` 会自动执行 `npm run build:offline` 并更新在线目录页。

## B. 同步 `aiagent88` UI 协作 Project Workspace

适用于需要让 UI 同学在 `aiagent88` 项目空间基于最新代码继续调优时：

1. **先防覆盖**：从 `.token.env` 读取 `aiagent88` Token（不打印凭据），在目标项目 Workspace 沙箱内执行 `git status --short` 和 `git diff --stat base`。若存在 UI 同学尚未导出的改动，**立即暂停并汇报**，由用户决定先导出补丁还是覆盖。
2. **同步源码与重置基线**：
   - 在本地打包干净源码：`git -C repos/config-panel-controls archive --format=zip -o <tmp.zip> HEAD`；
   - 通过 `ai-agent workspace files upload` / `extract` 覆盖到项目共享目录并删除临时压缩包；
   - 在沙箱内执行 `git add -A && git commit -m "sync <short-sha>" && git tag -f base`，然后执行 `npm ci && npm run build`。
3. **复验预览服务**：确认 `scripts/serve.mjs`（默认 `43230` 端口）运行且已通过 `publishUrl` 暴露，从外部 `curl` 核对 `/examples/catalog.html` 与 `/dist/index.js` 返回 HTTP `200`。

## C. 发包同步给宿主仓库（如 `repos/canvas` / `repos/echarts-canvas`）

1. 在 `repos/config-panel-controls` 执行 `npm pack`，确认产出的 `glacier-config-panel-controls-<version>.tgz` 与 `package.json` 版本一致。
2. 先读取目标宿主仓库的 `AGENTS.md` 和 `README.md`，按其固定依赖约定替换 `vendor/` 压缩包、更新 `package.json` 与 `package-lock.json`、运行宿主构建与测试并独立提交。
