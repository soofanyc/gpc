# config-panel-controls

配置面板共享的浏览器控件库（共 47 个 `gpc-*` 自定义元素）。原生 DOM、Alpine 和 React 可在侧栏中共用同一套控件。控件管理输入、预览和校验；宿主决定字段映射与数据保存。全库统一采用无硬边轻底色胶囊表面语言（`--pc-field-bg` / `--pc-soft` → 悬停微加深 → 聚焦切 `--pc-bg` + 主题描边）与**全局唯一回退与轻提示模式**（未改不显回退，已改在标签左侧显示 `5px` 主题点并在悬停时原位切换为 `14px` 矢量复位箭头，字段提示与来源统一收进 `gpc-info-hint` 轻浮层）。保存 ECharts 通用外观时，宿主必须使用[唯一保存入口](../ui-component/AGENTS.md#echarts-通用外观的唯一保存入口)。

## 组件速查

按领域查找所需控件、源码目录、接口文档和运行实例（启动 `npm start` 后监听 `http://127.0.0.1:43230/`）。

| 分类 | 元素名（省略 `gpc-` 前缀） | 源码目录 | 接口说明 | 展示与实例 |
| --- | --- | --- | --- | --- |
| 颜色与填充（17） | 基础：`color`、`opacity`、`fill-mode`、`item-colors`、`color-list`、`scale-strip`<br>填充：`fill`、`fill-geometry`、`gradient-stops`、`fill-layers`<br>调色板：`color-palette-picker`、`color-palette-editor`<br>色带与色阶：`color-ramp-picker`、`color-ramp-editor`、`color-scale`、`scale-ramp`、`scale-bands` | [src/color/](src/color/README.md) | [颜色与填充](docs/controls.md) | [集中展示与验收](http://127.0.0.1:43230/examples/color-showcase.html) · [单控场景](http://127.0.0.1:43230/examples/index.html) |
| 基础输入（8） | `number`、`text`、`switch`、`select`、`segments`、`font-family`、`search`、`multiline` | `src/inputs/` | [基础输入](docs/input-controls.md) · [搜索与多行](docs/text-entry.md) | [数值与选择](http://127.0.0.1:43230/examples/inputs.html) · [文本输入](http://127.0.0.1:43230/examples/text-entry.html) |
| 组合配置（8） | `range`、`typed-value`、`position`、`insets`、`stroke`、`corners`、`typography`、`box-position` | `src/composite/` | [组合配置](docs/composite-inputs.md) | [组合配置](http://127.0.0.1:43230/examples/composite.html) · [留白](http://127.0.0.1:43230/examples/insets.html) |
| 图片与缩略图（3） | `thumbnail-gallery`、`image-picker`、`background-image-settings` | `src/gallery/` | [图片与画廊](docs/image-gallery.md) | [背景图片与缩略图](http://127.0.0.1:43230/examples/image-gallery.html) |
| 字段说明与操作（10） | `field-label`、`feedback`、`info-hint`、`section`、`tag`、`count`、`reset`、`locate`、`remove`、`filter-chip` | `src/inspector/` | [字段操作](docs/inspector.md) | [标签与操作](http://127.0.0.1:43230/examples/inspector.html) |
| 原生 JSON（1） | `json-editor`（独立子入口 `@glacier/config-panel-controls/json-editor`） | `src/json-editor/` | [JSON 编辑器](docs/json-editor.md) | [JSON 编辑](http://127.0.0.1:43230/examples/json-editor.html) |

## 运行展示与实例

需要 Node.js 22 或以上。在仓库根运行以下命令：

```sh
npm ci
npm start
```

- **全量原子组件一页总览（暖灰 / 暮色）**：打开 [全部 47 个 `gpc-*` 组件总览](http://127.0.0.1:43230/examples/catalog.html)，在一页内切换 AI Agent 默认主题 **暖灰（`wireframe-mono`）** 与 **暮色（`frost-dusk`）**，检索、交互验收并统一检验禁用态。
- **颜色系列集中验收**：打开 [颜色与填充 · 集中展示与验收](http://127.0.0.1:43230/examples/color-showcase.html)，在一页内集中查看 17 个颜色类控件与 `gpc-stroke` 的浅色/深色主题、禁用态与实时回调。
- **单控场景实例**：打开 [颜色与填充单控实例](http://127.0.0.1:43230/)，按左侧菜单逐项体验按项配色、色带选择（悬停行内复制/编辑/删除与撤销删除）、色带编辑、调色板选择/编辑、分档色阶与填充图层。设计背景见 [颜色与填充设计](docs-design/color-fill.md) 与 [色阶对照](docs-design/color-scales.md)。
- **其他领域实例**：[图片与缩略图](http://127.0.0.1:43230/examples/image-gallery.html)、[标签与操作](http://127.0.0.1:43230/examples/inspector.html)、[数值与选择](http://127.0.0.1:43230/examples/inputs.html)、[组合配置](http://127.0.0.1:43230/examples/composite.html)、[四周留白](http://127.0.0.1:43230/examples/insets.html)、[搜索与多行](http://127.0.0.1:43230/examples/text-entry.html)、[原生 JSON](http://127.0.0.1:43230/examples/json-editor.html)。

## 在宿主中使用

运行 `npm pack`，将生成的 tgz 放入宿主 `vendor/`，用 `npm install ./vendor/<包文件名>` 安装并一并提交包和宿主 lockfile。原生 DOM 入口直接注册自定义元素；React 入口（`@glacier/config-panel-controls/react`）使用宿主已有的 React 16.8+。

```js
import '@glacier/config-panel-controls';

const field = document.createElement('gpc-color');
document.querySelector('aside').append(field);
function show(value) {
  field.config = { label: '背景色', format: 'css', value, onChange(next) {
    document.querySelector('.card').style.backgroundColor = next;
    show(next);
  }};
}
show('var(--accent)');
```

```jsx
import { PanelField } from '@glacier/config-panel-controls/react';

<PanelField control="gpc-color" config={{
  label: '轨道交通', value: sectorColor, onChange: setSectorColor, onReset: restoreCategoryColor
}} />
```

| 宿主 | 共用控件接法 | 值保存位置 |
| --- | --- | --- |
| HTML/CSS Canvas | 背景与文字的纯色/渐变用 `gpc-fill`，多层背景用 `gpc-fill-layers`，边框用 `gpc-stroke` | Canvas 将图层顺序、色标和方向合成 CSS 声明 |
| ECharts Canvas | 折线色用 `gpc-color`，热力图色阶用 `gpc-color-scale`，地图边界用 `gpc-stroke` | 原图编辑器写入选中图表的原生 Option 字段 |
| Component 配置面板 | 43218 统计图与占比图外观面板复用 `gpc-color`、`gpc-fill`、`gpc-color-palette-picker`、`gpc-color-ramp-picker` | 控件通过回调交付值，宿主提交至 `PATCH /api/chart-appearance`。[开发基线](../echarts-canvas/docs/通用外观模块开发基线.md) |

## 目录结构与测试

- `src/color/` 按 `shared/`、`basic/`、`fill/`、`palette/`、`ramp/` 分层管理颜色类基础与组合控件，目录说明见 [src/color/README.md](src/color/README.md)。
- `src/shared.js` 提供字段基类、主题变量映射与统一滚动条样式；默认按 `--gpc-*` → `@glacier/ui-theme` 根语义变量（`--text-body`、`--bg-card`、`--bg-popup`、`--bg-subtle`、`--border-default`、`--text-muted`、`--color-primary`、`--color-primary-weak`、`--color-primary-contrast`、`--bg-action`、`--border-action`、`--text-on-action`、`--color-error`、`--color-warning`、`--shadow-floating`、`--radius-xs`、`--scrollbar-*`）→ 兼容短名 → `light-dark(...)` 依次回退，宿主引入 `@glacier/ui-theme` 后无需额外胶水 CSS 即可自动跟随 6 套主题，同时保留 `--gpc-*` 最高覆写优先级。
- `adapters/react.js` 提供 React 包装；`examples/` 存放集中展示页与分领域实例。新领域在 `src/` 下另设目录，经 `src/index.js` 公开。
- 运行 `npm test` 使用本机 Chrome 执行全量回归（含颜色集中展示页验收）。解包安装后可用 `node node_modules/@glacier/config-panel-controls/scripts/serve.mjs` 直接启动包内实例，`PORT` 可指定端口。
