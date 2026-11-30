# GPC 组件扩展与优化工作规范

本规范是 `@glacier/config-panel-controls`（`gpc-*`）开发、优化与审查的唯一权威标准。执行步骤见 [gpc-control-builder](../skills/gpc-control-builder/SKILL.md)，下游发包与同步见 [可选下游同步](../skills/gpc-control-builder/references/optional-sync.md)。

## 1. 任务分流与门禁矩阵

按变更类型决定必需的同步范围与检查门禁，避免小修过度流程化或新组件漏同步：

| 任务类型 | 源码与导出 | 目录页与文档 | 自动化测试 | 双主题目视 | 版本与审查 |
| --- | --- | --- | --- | --- | --- |
| 新增控件 | 实现 + `src/index.js`（或独立子入口） | `catalog.html` / `catalog.js`、`README.md`、`docs/*.md` | `npm test` + 新增回归 + `catalog.test.mjs` + `build:offline` | 暖灰 / 暮色全项核对 | `minor` + 双轴审查 |
| 扩展既有控件 | 扩展 `config` / 交互，保持向后兼容 | 同步 `catalog.js` 演示与 `docs/*.md` | `npm test` + 新增边界回归 + `build:offline` | 暖灰 / 暮色核对受影响控件 | `minor` + 双轴审查 |
| 纯视觉与样式优化 | 仅改样式或 `--pc-*` 映射 | 不改契约时不动文档 | `npm test` + `build:offline` | 暖灰 / 暮色 + 窄宽核对 | `patch`（按需） |
| 缺陷修复 | 修复实现，同查空态/错误态/禁用态 | 契约变化时同步 `docs/*.md` | `npm test` + 复现回归 + `build:offline` | 暖灰 / 暮色核对修复点 | `patch` |

## 2. 确定性硬约束（MUST）

### 2.1 归属与导出边界

- 控件按职责归入 `src/inputs`、`src/inspector`、`src/composite`、`src/color`、`src/gallery`、`src/json-editor` 六类目录。
- 常规控件在 `src/index.js` 注册导出；独立子入口（`inspector`、`json-editor`、`react`）同步维护 `package.json` 的 `exports` 与 `scripts/build.mjs`。
- 公开 `config` 字段、回调（`onPreview` / `onChange` / `onReset` / `onFeedback`）、具名插槽（如 `slot="value"`）与公开方法（如 `cancelDraft()`、`focusWidth()`、`focusCorner()`）保持向后兼容；破坏性变更升级 `major` 并在提交说明写明迁移范围。

### 2.2 主题桥接与视觉底线

- 控件继承 `PanelControl`（[src/shared.js](../src/shared.js)），所有界面颜色消费 `--pc-*` 语义变量（自动桥接 `@glacier/ui-theme`），不在组件内硬编码浅/深色表面或文字色值。
- `src/` 下所有 `font-size` 与 `font` 简写字号 `>= 11px`（由 `tests/guardrails.test.mjs` 机械校验）。
- 禁止使用 `backdrop-filter: blur(...)`（由 `tests/guardrails.test.mjs` 机械校验）。
- 兼容全部 8 套活跃主题（由 `tests/theme-bridge.test.mjs` 校验），目视优先保证 **暖灰（`wireframe-mono`）** 与 **暮色（`frost-dusk`）** 对比度与层次清晰。

### 2.3 交互、草稿与无障碍底线

- 完整响应 `disabled` 禁用态；宿主切换 `scope` 或目标元素时调用 `cancelDraft()` 清理未提交草稿，不把旧目标草稿误写入新目标。
- 单项回退统一接入 `gpc-reset`（未改隐藏；已改静态显示 `5px` 主题点，悬停/聚焦变为 `14px` 复位箭头）；字段说明统一收进 `gpc-info-hint` 轻浮层。
- 输入型控件保护 IME 组合态（忽略 `event.isComposing` 与 `event.keyCode === 229` 的回车提交）。
- 保留 `:focus-visible` 焦点环、`@media (pointer: coarse)` 触控尺寸与 `prefers-reduced-motion` 降级。
- 切换单位或模式（含超过 3 项单位切换 `<select>`）时确保只触发一次 `onChange`，避免失焦与切换各发一次脏提交。

### 2.4 浮层与嵌套 Shadow DOM 底线

- 浮层使用原生 `popover="manual"` + `popoverSurfaceStyles` + `positionFloatingPopover`，避免被宿主滚动容器裁切。
- 涉及嵌套子控件（如 `gpc-typed-value` 内嵌 `gpc-text` / `gpc-number`）时，外部点击需跨 ShadowRoot 提交当前焦点输入、检测深层子控件错误并在有错时保留弹层；按 `Escape` 取消草稿、关闭弹层并将焦点归还触发器。

## 3. 留给实现的自由空间

下列事项属于主观设计或局部实现，按 [README.md](../README.md) 的视觉基线自主判断，不设硬性规定：

- 组件内部私有 DOM 结构、样式拆分方式与微调间距；
- 过渡节奏（满足 `prefers-reduced-motion` 前提下）；
- 目录页示例的演示文案与初始模拟数据。

## 4. 交付与审查检查表

提交前逐项核对以下门禁；任一适用项未通过，不得声明完成：

### 4.1 自动化门禁（MUST）

执行 `npm test && npm run build:offline`，全部通过且零未捕获页面错误：

- `tests/guardrails.test.mjs`：`src/` 无 `< 11px` 字号、无 `backdrop-filter: blur`、`README.md` 总数与 6 组清单/计数与 `src/` 实际注册标签完全一致、`package.json` 导出产物齐全、非 `json-editor` 控件均已接入主入口。
- `tests/catalog.test.mjs`：`src/` 注册的全部 `gpc-*` 控件 100% 挂载到 `examples/catalog.html`，顶部总数、子导航徽章与分组标题数一致，支持暖灰/暮色切换、检索与禁用态。
- `tests/theme-bridge.test.mjs`：8 套活跃主题根变量桥接与 `--gpc-*` 覆盖优先级通过。
- 受影响控件的专项浏览器回归覆盖核心交互、边界输入、非法草稿保错、键盘操作、跨 Shadow DOM 提交及禁用态。
- `npm run build:offline` 成功生成 `dist/gpc-controls-catalog-offline.html`。

### 4.2 目视与发布核对（SHOULD / MUST 按任务分流）

- 在真实 Chrome 打开 `examples/catalog.html` 或对应示例页，核对 **暖灰** 与 **暮色** 下的文字对比度、240–280px 窄宽输入区、弹层定位及禁用态，无截断、重叠或控制台报错。
- 涉及发包或功能变更时，按语义化版本更新 `package.json`，并运行 `npm install --package-lock-only` 同步 `package-lock.json`。
- 仅在 `repos/config-panel-controls` 内独立提交本任务改动，保留其他未提交内容；提交说明写清改动、版本号与实测命令结果。

## 5. 协作与下游同步边界

- **主干开发**：在 `repos/config-panel-controls` 本地验证并独立提交即完成主干交付，不默认推送远端或修改宿主仓库。
- **UI 协作补丁回收（`aiagent88` → 本地）**：UI 同学在 `aiagent88` 项目空间「配置面板组件优化」通过 Agent 导出 `gpc-ui-changes.patch` 后，研发在本地 `repos/config-panel-controls` 执行 `git apply --check` / `git apply`，按第 4 节完成自动化测试与双主题目视后再独立提交。
- **下游同步（本地 → GitHub / `aiagent88` / 宿主）**：仅在用户明确要求时，按 [可选下游同步](../skills/gpc-control-builder/references/optional-sync.md) 执行；同步 `aiagent88` 前必须先检查沙箱 `git status` 与 `git diff base`，防止覆盖未回收的 UI 改动。
