# 可选下游同步（不在主干）

仅在用户明确要求时执行对应分支；推送或发包前确认主干步骤（`npm test`、`npm run build:offline` 及 `repos/config-panel-controls` 独立提交）均已完成。

## A. 推送 GitHub（触发 GitHub Pages 目录页更新）

1. 检查 `git -C repos/config-panel-controls status -s` 工作区干净、`git -C repos/config-panel-controls log -2 --oneline` 目标提交已就位。
2. 推送主干：`git -C repos/config-panel-controls push origin main`。
3. `.github/workflows/pages.yml` 会自动执行 `npm run build:offline` 并更新在线目录页。

## B. 与 `aiagent88` UI 协作 Project Workspace 双向同步

项目空间：「配置面板组件优化」（`me` / `zhangye` 共享），沙箱预览端口 `43230`。从 `.token.env` 读取 `aiagent88` Token 时严禁打印凭据。

### B1. 回收 UI 协作补丁（`aiagent88` → 本地）

1. 通过 `ai-agent workspace files download` 下载沙箱导出的 `gpc-ui-changes.patch`（或由用户提供本地路径）。
2. 在 `repos/config-panel-controls` 先执行 `git apply --check gpc-ui-changes.patch` 校验无冲突，再执行 `git apply gpc-ui-changes.patch`。
3. 按 [开发与验收规范](../../../docs/development-standard.md) 第 4 节执行 `npm test`、`npm run build:offline` 与暖灰/暮色双主题目视验收，确认无违背硬约束后按需升版并独立提交。

### B2. 同步最新主干给 UI（本地 → `aiagent88`）

1. **先防覆盖**：在目标项目 Workspace 沙箱内执行 `git status --short` 和 `git diff --stat base`。若存在 UI 同学尚未回收的改动，**立即暂停并汇报**，由用户决定先执行 B1 回收补丁还是覆盖。
2. **同步源码与重置基线**：
   - 本地打包干净源码：`git -C repos/config-panel-controls archive --format=zip -o <tmp.zip> HEAD`；
   - 通过 `ai-agent workspace files upload` 上传压缩包后，在沙箱内执行原地覆盖解压（不要用 `workspace files extract`，否则同名文件会生成 `(2)` 副本）：`git ls-files -z | xargs -0 rm -f && unzip -oq <tmp.zip> -d . && rm -f <tmp.zip>`；
   - 在沙箱内执行 `git add -A && git commit -m "sync <short-sha>" && git tag -f base`，再执行 `npm ci && npm run build`。
3. **复验预览服务**：确认 `scripts/serve.mjs`（`43230` 端口）运行且已通过 `publishUrl` 暴露，从外部 `curl` 核对 `/examples/catalog.html` 与 `/dist/index.js` 返回 HTTP `200`。

## C. 发包同步给宿主仓库（如 `repos/canvas` / `repos/echarts-canvas`）

1. 在 `repos/config-panel-controls` 执行 `npm pack`，确认产出的 `glacier-config-panel-controls-<version>.tgz` 与 `package.json` 版本一致。
2. 先读取目标宿主仓库的 `AGENTS.md` 和 `README.md`，按其固定依赖约定替换 `vendor/` 压缩包、更新 `package.json` 与 `package-lock.json`、运行宿主构建与测试并独立提交。
