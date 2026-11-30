# @glacier/config-panel-controls

本仓库维护共享配置面板原子与复合控件（`gpc-*`），为独立 Git 仓库，只在仓库根目录维护 `package-lock.json`。

## 必读入口

- **开发、扩展、优化或修复 `gpc-*` 控件**：遵循 [gpc-control-builder](skills/gpc-control-builder/SKILL.md) 执行流程，并按 [开发与验收规范](docs/development-standard.md) 核对约束与门禁。
- **组件清单、入口与视觉基线**：见 [README.md](README.md) 及对应分类的 `docs/*.md`。
- **推送 GitHub、同步 `aiagent88` 协作 Workspace 或向宿主发包**（仅在用户明确要求时执行）：见 [可选下游同步](skills/gpc-control-builder/references/optional-sync.md)。

## 验证与提交

- 交付前在本仓库执行 `npm test && npm run build:offline`，并在真实 Chrome 目视核对 **暖灰** 与 **暮色** 双主题。
- 仅提交本任务改动，保留工作区其他未提交文件；不顺手修改外部宿主仓库或主仓。
- 提交说明写清变更、版本号（如有）与实际通过的验证结果。
