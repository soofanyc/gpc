# @glacier/config-panel-controls (`gpc-*`)

共享配置面板的浏览器原子与复合控件库（共 **48 个 `gpc-*` 自定义元素**），基于 Lit Web Components（Shadow DOM），原生 DOM、Alpine 和 React 宿主均可直接使用。

- **在线组件总览（GitHub Pages）**：https://soofanyc.github.io/gpc/ （一页查看全部 48 个组件，支持 **暖灰（默认）** / **暮色** 切换、搜索过滤与禁用态验收）
- **扩展与验收规范**：[开发与验收规范](docs/development-standard.md)（任务分流门禁、硬约束、审查检查表与 `aiagent88` UI 协作收口）

---

## 快速开始

需要 Node.js 22 或以上（仓库 `vendor/` 已内置内部依赖包，clone 后可直接运行）：

```sh
npm ci
npm start                # 本地启动实例服务：http://127.0.0.1:43230/examples/catalog.html
npm run build:offline    # 生成单文件离线预览：dist/gpc-controls-catalog-offline.html
npm test                 # 使用本机 Chrome 运行全部自动化回归（含守卫、目录页与 8 套主题桥接校验）
```

### 主要示例入口（`npm start` 后访问）

| 页面 | 地址 | 说明 |
| --- | --- | --- |
| **全量原子组件总览** | `http://127.0.0.1:43230/examples/catalog.html` | 全部 48 个组件一页集中展示（暖灰 / 暮色切换、检索、禁用态） |
| 颜色与填充集中验收 | `http://127.0.0.1:43230/examples/color-showcase.html` | 17 个颜色类控件 + `gpc-stroke` 深度交互与回调验收 |
| 基础输入 / 字段操作 / 组合配置 | `/examples/inputs.html` · `/examples/inspector.html` · `/examples/composite.html` | 分领域单控与组合交互场景 |
| 图片画廊 / 留白 / 搜索多行 / JSON | `/examples/image-gallery.html` · `/examples/insets.html` · `/examples/text-entry.html` · `/examples/json-editor.html` | 专项交互场景 |

---

## 组件目录（48 个 `gpc-*`）

| 分类 | 数量 | 元素名（省略 `gpc-` 前缀） | 源码目录 | 接口文档 |
| --- | --- | --- | --- | --- |
| 基础输入与选择 | 9 | `number`、`slider`、`text`、`switch`、`select`、`segments`、`font-family`、`search`、`multiline` | `src/inputs/` | [基础输入](docs/input-controls.md) · [搜索与多行](docs/text-entry.md) |
| 字段说明与操作 | 10 | `section`、`field-label`、`feedback`、`info-hint`、`reset`、`tag`、`count`、`locate`、`remove`、`filter-chip` | `src/inspector/` | [字段操作](docs/inspector.md) |
| 组合配置 | 8 | `stroke`、`corners`、`typography`、`box-position`、`range`、`typed-value`、`position`、`insets` | `src/composite/` | [组合配置](docs/composite-inputs.md) |
| 颜色与填充 | 17 | 基础：`color`、`opacity`、`fill-mode`、`item-colors`、`color-list`、`scale-strip`<br>填充：`fill`、`fill-geometry`、`gradient-stops`、`fill-layers`<br>调色板：`color-palette-picker`、`color-palette-editor`<br>色带与色阶：`color-ramp-picker`、`color-ramp-editor`、`color-scale`、`scale-ramp`、`scale-bands` | [src/color/](src/color/README.md) | [颜色与填充](docs/controls.md) |
| 图片与缩略图 | 3 | `thumbnail-gallery`、`image-picker`、`background-image-settings` | `src/gallery/` | [图片与画廊](docs/image-gallery.md) |
| 原生 JSON | 1 | `json-editor`（独立子入口 `@glacier/config-panel-controls/json-editor`） | `src/json-editor/` | [JSON 编辑器](docs/json-editor.md) |

---

## UI 视觉优化指南

面向参与样式打磨的 UI 同学，核心样式集中于以下位置：

1. **全局视觉底座与弹层基元**：[src/shared.js](src/shared.js)
   - 定义全部 `--pc-*` 内部变量，按 `--gpc-*` → `@glacier/ui-theme` 根语义变量（`--bg-card`、`--bg-subtle`、`--bg-popup`、`--border-default`、`--color-primary`、`--color-primary-weak`、`--bg-action`、`--text-on-action`、`--text-body`、`--text-muted`、`--shadow-floating`、`--radius-xs`、`--scrollbar-*`）自动桥接，无需宿主写胶水 CSS。
   - 统一采用**无硬边轻底色胶囊**（`--pc-field-bg` / `--pc-soft` → 悬停微加深 → 聚焦切 `--pc-bg` + 主题描边与聚焦环）与 `popoverSurfaceStyles` 弹层样式。
2. **主题校验基准**：优先保证 **暖灰（`wireframe-mono`，浅色默认）** 与 **暮色（`frost-dusk`，暖炭黑深色）** 视觉精致，并保持全部 **8 套活跃主题**（另含霜白、晨露、墨金、樱粉、冰川蓝、星云蓝）在 `npm test` 下全通。
3. **不可破坏的交互与可访问性约束**：
   - 不在组件内硬编码浅/深色固定色值，全部走 `--pc-*` 语义变量。
   - 字号下限 `≥ 11px`；保留 `:focus-visible` 焦点环、`@media (pointer: coarse)` 触控高度与 `prefers-reduced-motion`。
   - 单项回退统一使用 `gpc-reset`（未改不显示；已改静态显示 `5px` 主题点，悬停/聚焦原位变为 `14px` 矢量复位箭头）；字段说明统一收进 `gpc-info-hint` 轻浮层。
   - 保持既有 DOM 角色、具名插槽与公共方法（如 `gpc-stroke.focusWidth()`、`gpc-corners.focusCorner()`、`gpc-color` 的 `slot="value"`）兼容。

---

## 在宿主中使用

运行 `npm pack`，将生成的 `.tgz` 放入宿主 `vendor/` 目录并安装。原生 DOM 入口直接注册自定义元素；React 入口（`@glacier/config-panel-controls/react`）提供 `PanelField` 包装。

```js
import '@glacier/config-panel-controls';

const field = document.createElement('gpc-color');
document.querySelector('aside').append(field);
field.config = {
  label: '背景色',
  format: 'css',
  value: '#b45f43',
  onChange(next) {
    console.log(next);
  }
};
```

```jsx
import { PanelField } from '@glacier/config-panel-controls/react';

<PanelField control="gpc-color" config={{ label: '主题色', value: '#b45f43', onChange: setColor }} />;
```

---

## 目录结构

- `src/`：全部 48 个控件源码（`shared.js`、`inputs/`、`inspector/`、`composite/`、`color/`、`gallery/`、`json-editor/`）。
- `examples/`：全量组件总览（`catalog.*`）与分领域交互示例。
- `scripts/`：构建脚本（`build.mjs`）、离线单页构建脚本（`build-offline-catalog.mjs`）与本地静态服务（`serve.mjs`）。
- `adapters/`：React 适配层。
- `docs/` 与 `docs-design/`：接口说明与设计参考。
- `tests/`：基于本机 Chrome 的 Playwright 自动化测试。
- `vendor/`：离线内置依赖包（`@glacier/ui-theme`、`@glacier/content-view`）。
