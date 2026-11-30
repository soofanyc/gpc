---
name: gpc-control-builder
description: 开发、增强或修复 @glacier/config-panel-controls（gpc-*）原子与复合控件，跑通源码实现、全量目录页同步、回归测试、双主题目视验收与独立提交。不用于仅在宿主页面消费现有 gpc-* 控件。
---

# GPC 原子组件开发

在独立仓库 `repos/config-panel-controls` 内完成 `gpc-*` 控件的新增、扩展或缺陷修复。主干流程止步于本仓库验证通过并独立提交；推送 GitHub、同步 `aiagent88` 协作 Workspace 或发包给宿主仓库均属可选动作，仅在用户明确要求时按[可选下游同步](references/optional-sync.md)执行。

## 1. 确定契约与归属

读取 `README.md`、`src/shared.js`、同分类既有控件源码及对应 `docs/*.md`，明确：

- 新增控件还是扩展既有控件，以及所属分类目录（`inputs / inspector / composite / color / gallery / json-editor`）；
- 对外 `config` 契约、回调（`onPreview` / `onChange` / `onReset` / `onFeedback`）、具名插槽与公开方法（`cancelDraft()`、`focus*()`）；
- 现有测试与示例入口（`tests/`、`examples/`）。

完成条件：能够准确列出本次新增或变更的公开配置、回调和受影响文件。

## 2. 实现控件与硬约束

在对应分类目录实现或修改组件，并将新控件注册到 `src/index.js`（独立子入口按 `package.json` 的 `exports` 维护）。视觉微调按 `README.md` 的视觉基线自主完成，下列工程约束必须满足：

- **底座与主题**：继承 `PanelControl`，所有颜色消费 `--pc-*` 语义变量（桥接 `@glacier/ui-theme`），兼容全部 8 套活跃主题；字号保持 `>= 11px`。
- **交互与无障碍**：完整处理 `disabled`、`scope`/`target` 切换调用 `cancelDraft()`、方案 A `gpc-reset`、IME 组合态保护（`isComposing` / `keyCode === 229`）、`:focus-visible` 焦点环与 `@media (pointer: coarse)` 触控尺寸。
- **浮层与嵌套 Shadow DOM**：浮层使用 `popover="manual"` + `popoverSurfaceStyles` + `positionFloatingPopover`；涉及嵌套子控件（如 `gpc-typed-value` 内嵌 `gpc-text` / `gpc-number`）时，点击外部需跨 ShadowRoot 提交当前焦点输入、检测深层子控件错误并在有错时保留弹层，Esc 取消草稿并归还焦点。
- **单次提交**：切换单位或模式（含 `>3` 单位切 `<select>`）时确保草稿只触发一次 `onChange`，避免失焦与切换各发一次脏提交。

完成条件：源码与导出就绪，`npm run build` 无报错。

## 3. 同步目录页与文档

每次新增控件或增强交互能力，必须同步：

- **全量目录页**：更新 `examples/catalog.js`（挂载新卡片或把新特性接到对应卡片的交互与状态回显，确保响应「禁用态」与「重置示例」）和 `examples/catalog.html`（同步顶部总数、子导航及分组计数）；
- **组件清单与接口文档**：更新 `README.md` 的组件数量与目录表，以及对应分类的 `docs/*.md`。

完成条件：`examples/catalog.html` 挂载了 `src/` 中注册的全部 `gpc-*` 控件，总计数与各分组计数一致，文档与实际 `config` 一致。

## 4. 回归测试与双主题目视验收

- 在 `tests/` 补充或更新 Playwright 浏览器回归测试：覆盖核心交互、边界输入、非法草稿保错、键盘操作、跨 Shadow DOM 失焦提交及禁用态；新增控件同步更新 `tests/catalog.test.mjs` 的 `EXPECTED_CONTROLS`。
- 运行完整验证：`npm test`（含 8 套主题桥接及目录页计数机械校验）和 `npm run build:offline`。
- 在真实 Chrome 打开 `examples/catalog.html` 或对应示例页，目视核对 **暖灰（默认）** 与 **暮色** 两个基准主题下的对比度、窄宽输入区与弹层定位，确认无截断、重叠或控制台报错。

完成条件：`npm test` 全量通过、`npm run build:offline` 成功，且暖灰/暮色双主题目视无异常。

## 5. 版本与独立提交

- 按语义化版本更新 `repos/config-panel-controls/package.json`（并运行 `npm install --package-lock-only` 同步 `package-lock.json`）。
- 仅在 `repos/config-panel-controls` 内提交本次改动（保留其他未提交文件，不顺手修改主仓），提交说明写清改动与实测结果。

仅当用户明确要求推送 GitHub Pages、更新 `aiagent88` 的 UI 协作 Project Workspace 或向宿主仓库发包时，继续读取并执行[可选下游同步](references/optional-sync.md)。
