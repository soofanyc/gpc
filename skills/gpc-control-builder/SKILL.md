---
name: gpc-control-builder
description: 开发、增强、优化或修复 @glacier/config-panel-controls（gpc-*）原子与复合控件，按开发与验收规范跑通契约设计、实现、目录页与文档同步、自动化守卫、双主题目视与独立提交。不用于仅在宿主页面消费现有 gpc-* 控件。
---

# GPC 原子组件开发

在独立仓库 `repos/config-panel-controls` 内完成 `gpc-*` 控件的新增、扩展、视觉优化或缺陷修复。权威硬约束、任务分流矩阵与验收检查表见 [开发与验收规范](../../docs/development-standard.md)。

主干流程止步于本仓库验证通过并独立提交；推送 GitHub、与 `aiagent88` UI 协作空间双向同步（回收补丁 / 推送主干）或向宿主仓库发包均属可选动作，仅在用户明确要求时按 [可选下游同步](references/optional-sync.md) 执行。

## 1. 定级与确定契约

先读取 [开发与验收规范](../../docs/development-standard.md) 第 1 节确定本次任务类型（新增控件 / 扩展既有控件 / 纯视觉优化 / 缺陷修复）及对应门禁；再读取 `README.md`、`src/shared.js`、同分类既有控件源码与对应 `docs/*.md`，明确：

- 所属分类目录与导出入口（主入口 `src/index.js` 或独立子入口）；
- 新增或变更的公开 `config`、回调（`onPreview` / `onChange` / `onReset` / `onFeedback`）、具名插槽与公开方法；
- 受影响的示例页与回归测试文件。

完成条件：已确定任务分流级别、公开契约变更点与受影响文件清单。

## 2. 实现控件与满足硬约束

在对应分类目录实现或修改组件，按需更新 `src/index.js`（或独立子入口 `package.json` `exports` 与 `scripts/build.mjs`）。严格满足 [开发与验收规范](../../docs/development-standard.md) 第 2 节全部 MUST 约束（`PanelControl` + `--pc-*` 主题桥接、`>= 11px`、无 `blur`、`disabled`、`cancelDraft()`、IME 保护、无障碍、浮层与嵌套 Shadow DOM 失焦提交、切换单次 `onChange`）；主观视觉微调按第 3 节与 `README.md` 视觉基线自主完成。

完成条件：源码与导出就绪，`npm run build` 无报错。

## 3. 同步目录页与文档

按任务分流矩阵同步受影响的公开面：

- **全量目录页**：更新 `examples/catalog.js`（挂载新卡片或接入新特性交互，响应「禁用态」与「重置示例」）和 `examples/catalog.html`（同步顶部总数、子导航及分组计数）；
- **组件清单与接口文档**：更新 `README.md` 的组件总数与目录表，以及对应分类的 `docs/*.md`。

完成条件：目录页挂载 `src/` 注册的全部 `gpc-*` 控件，总计数、分组计数及 `README.md` 与 `docs/*.md` 全部与实现一致。

## 4. 自动化门禁与双主题目视验收

按 [开发与验收规范](../../docs/development-standard.md) 第 4 节逐项核验：

- 在 `tests/` 补充或更新受影响控件的 Playwright 回归测试；新增控件同步更新 `tests/catalog.test.mjs` 的 `EXPECTED_CONTROLS`；
- 运行 `npm test`（含 `guardrails.test.mjs`、`catalog.test.mjs`、`theme-bridge.test.mjs` 及功能回归）与 `npm run build:offline`；
- 在真实 Chrome 打开 `examples/catalog.html` 或对应示例页，目视核对 **暖灰（默认）** 与 **暮色** 双主题下的对比度、窄宽（240–280px）布局、弹层定位及禁用态，确认零控制台报错。

完成条件：`npm test` 全量通过、`npm run build:offline` 成功，且暖灰/暮色双主题目视无异常。

## 5. 审查、版本与独立提交

- 按任务分流矩阵完成代码审查与版本更新（更新 `package.json` 并执行 `npm install --package-lock-only` 同步 `package-lock.json`）。
- 仅在 `repos/config-panel-controls` 内独立提交本任务改动（保留其他未提交内容），提交说明写清改动、版本号与实测结果。

仅当用户明确要求推送 GitHub、与 `aiagent88` 协作 Workspace 回收补丁或同步主干、或向宿主仓库发包时，继续读取并执行 [可选下游同步](references/optional-sync.md)。
