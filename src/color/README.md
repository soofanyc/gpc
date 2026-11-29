# 颜色与填充组件（`src/color`）

本目录包含 `@glacier/config-panel-controls` 的 17 个颜色、填充、调色板与色带自定义元素，以及对应的色值解析和色标计算模块。入口文件为 [index.js](index.js)，由包根 [src/index.js](../index.js) 统一导出和注册。

- 集中展示与验收页：[color-showcase.html](../../examples/color-showcase.html)（启动 `npm start` 后访问 `http://127.0.0.1:43230/examples/color-showcase.html`）
- 单控件场景示例：[examples/index.html](../../examples/index.html)
- 完整字段与回调说明：[docs/controls.md](../../docs/controls.md)

## 目录分类与依赖边界

| 目录 | 职责 | 允许依赖 |
| --- | --- | --- |
| `shared/` | 颜色域共用底层：色值解析与透明度合成（`value.js`）、色标排序与插值（`stops.js`）、共用图标（`icons.js`）、弹窗壳样式（`editor-shell-styles.js`）与列表选择器基类（`library-picker.js`） | 仅依赖 `src/shared.js` 与 `shared/` 内部 |
| `basic/` | 颜色类基础原子控件：单色取色、透明度、填充方式、色样条、有序色表、按项配色 | `shared/`、`src/shared.js` |
| `fill/` | 填充组合与图层：纯色/渐变填充卡片、渐变几何、多色标编辑、多图层排序 | `shared/`、`basic/`、`src/shared.js` |
| `palette/` | 分类调色板选择、库管理与编辑器，以及内置分类预设（`categoricalPresets`） | `shared/`、`basic/`、`src/inputs/number.js`、`src/shared.js` |
| `ramp/` | 连续色带选择、编辑、连续色阶与分档表，以及内置连续预设（`continuousPresets`） | `shared/`、`basic/`、`src/shared.js` |

跨类组件 `gpc-stroke` 位于 [src/composite/stroke.js](../composite/stroke.js)，复用 `shared/value.js` 与 `basic/` 中的单色、透明度控件。

## 组件清单

### 基础颜色（`basic/`）

| 元素名 | 源文件 | 用途 | 验收锚点 |
| --- | --- | --- | --- |
| `gpc-color` | [color-input.js](basic/color-input.js) | 单色输入与 Popover 取色器（支持 `hex` / `css`、快捷色、最近使用、`swatchOnly`、`confirm`） | [基础颜色](../../examples/color-showcase.html#basic) |
| `gpc-opacity` | [basic.js](basic/basic.js) | 0–100 透明度滑块与数值输入（支持 `hideLabel` 棋盘格渐变轨道与混合值 `null`） | [基础颜色](../../examples/color-showcase.html#basic) |
| `gpc-fill-mode` | [basic.js](basic/basic.js) | 纯色 / 渐变填充模式分段切换 | [基础颜色](../../examples/color-showcase.html#basic) |
| `gpc-item-colors` | [item-colors.js](basic/item-colors.js) | 按项配色卡片（列表 + 底部单色编辑条、`已改` 徽标、宿主来源标签与单项还原） | [基础颜色](../../examples/color-showcase.html#basic) |
| `gpc-color-list` | [color-list.js](basic/color-list.js) | 有序多色列表（允许重复色，支持增删与换序） | [基础颜色](../../examples/color-showcase.html#basic) |
| `gpc-scale-strip` | [scale-strip.js](basic/scale-strip.js) | 只读连续色带或分档离散色样条 | [基础颜色](../../examples/color-showcase.html#basic) |

### 填充与图层（`fill/`）

| 元素名 | 源文件 | 用途 | 验收锚点 |
| --- | --- | --- | --- |
| `gpc-fill` | [fill.js](fill/fill.js) | 组合填充卡片（纯色、线性/径向渐变、整体透明度、原色对比与预览/应用） | [填充与图层](../../examples/color-showcase.html#fill) |
| `gpc-fill-geometry` | [fill-geometry.js](fill/fill-geometry.js) | 线性角度盘与径向圆心/半径编辑 | [填充与图层](../../examples/color-showcase.html#fill) |
| `gpc-gradient-stops` | [gradient-stops.js](fill/gradient-stops.js) | 多色标拖拽、增删、位置百分比与单色标透明度编辑 | [填充与图层](../../examples/color-showcase.html#fill) |
| `gpc-fill-layers` | [layers.js](fill/layers.js) | 多层背景/填充排序、显隐、添加与删除 | [填充与图层](../../examples/color-showcase.html#fill) |

### 分类调色板（`palette/`）

| 元素名 | 源文件 | 用途 | 验收锚点 |
| --- | --- | --- | --- |
| `gpc-color-palette-picker` | [palette-picker.js](palette/palette-picker.js) | 分类调色板点选、单色微调、预设库管理与撤销删除 | [分类调色板](../../examples/color-showcase.html#palette) |
| `gpc-color-palette-editor` | [palette-editor.js](palette/palette-editor.js) | 分类调色板编辑器（名称、色块增删换序、单色透明度与反转） | [分类调色板](../../examples/color-showcase.html#palette) |

### 连续色带与色阶（`ramp/`）

| 元素名 | 源文件 | 用途 | 验收锚点 |
| --- | --- | --- | --- |
| `gpc-color-ramp-picker` | [ramp-picker.js](ramp/ramp-picker.js) | 连续色带列表选择、行内复制/编辑/删除、撤销删除与新建 | [色带与色阶](../../examples/color-showcase.html#ramp) |
| `gpc-color-ramp-editor` | [ramp-editor.js](ramp/ramp-editor.js) | 连续色带编辑器（统一尺标卡片、色标拖拽、透明轨道与反转/还原） | [色带与色阶](../../examples/color-showcase.html#ramp) |
| `gpc-color-scale` | [scale.js](ramp/scale.js) | 连续色阶配置（显示开关、最小/最大值与色带选择） | [色带与色阶](../../examples/color-showcase.html#ramp) |
| `gpc-scale-ramp` | [scale.js](ramp/scale.js) | 预置色带快速单选（支持连续或 `mode: 'bands'` 分档样式） | [色带与色阶](../../examples/color-showcase.html#ramp) |
| `gpc-scale-bands` | [scale-bands.js](ramp/scale-bands.js) | 分档色阶明细表（区间、命中格数、单档取色与自定义操作插槽） | [色带与色阶](../../examples/color-showcase.html#ramp) |

## 共用工具导出

[index.js](index.js) 向外导出以下辅助接口：

- `readColor(text, format, element)` / `withAlpha(parsed, percent)`：来自 [shared/value.js](shared/value.js)
- `fillPreview(nativePaint)`：来自 [fill/fill.js](fill/fill.js)
- `categoricalPresets`：来自 [palette/categorical-palettes.js](palette/categorical-palettes.js)
- `continuousPresets`：来自 [ramp/presets.js](ramp/presets.js)

## 共享约定

- **主题与滚动条**：所有控件继承 `PanelControl.styles`（[src/shared.js](../shared.js)），消费 `--gpc-*` 或宿主 `--surface` / `--accent` 变量；内部滚动区域自动应用统一的细胶囊主题滚动条。
- **预览与撤回**：拖动或草稿编辑调用 `onPreview`，确认提交调用 `onChange`，按 `Esc`、取消或切换 `scope` 时撤回预览且不写入宿主。
- **验证命令**：在仓库根目录运行 `npm test` 执行全量浏览器回归（含集中展示页测试 `tests/color-showcase.test.mjs`）。
