# 标签、提示与单项操作

浏览器中导入 `@glacier/config-panel-controls/inspector` 即可登记以下十个元素。包的主入口也会登记这些元素。和颜色控件一样，给 `element.config` 赋一个新对象即可更新，无须替换已聚焦的字段。控件继承共享主题变量。[可操作实例](http://127.0.0.1:43230/examples/inspector.html)

> **全局唯一模式规定（MUST）**：全平台所有配置面板的单项回退与字段提示必须统一使用 `gpc-reset`（未改不显示；已改在标签左侧显示 `5px` 主题色圆点，悬停或聚焦该字段行时通过 `--gpc-reset-reveal: 1` 原位变为 `14×14` 矢量复位箭头）与 `gpc-info-hint`（`i` 常规说明 / `!` 覆盖注意轻浮层）。禁止使用 Unicode 字符（如 `⤿` / `↶`）、禁用态常驻还原按钮或在字段下平铺大段来源/提示文案。

| 元素 | 输入和交互 |
| --- | --- |
| `gpc-field-label` | `label` 是字段名，`prefix`、`unit` 和 `source` 可选。把已有的原生输入放进 `slot="control"`，点字段名即可聚焦。外部输入可用 `htmlFor` 关联同一 DOM 树里的 ID。`slot="action"` 可放单项还原。 |
| `gpc-section` | 轻量折叠属性分组（头高 34px，展开不涂整条底色）。支持声明式属性（`label`、`open`、`first`、`disabled`）或 `config`（`label`、`open`、`collapsible`、`count`、`info`、`onReset`、`onToggle`）。右侧操作放 `slot="actions"`（点击不触发展开/收起），正文放默认插槽。 |
| `gpc-feedback` | `text` 是错误或只读告警正文，`kind` 可选 `hint`、`readonly` 或 `error`。错误用 `role="alert"` 播报。宿主设置输入的 `aria-invalid` 并通过 `aria-describedby` 引用提示元素。 |
| `gpc-info-hint` | 全局轻提示图标（`kind: 'info' \| 'warn'`、`title`、`text`、`meta`、`actions`）。平时仅显示 `18×18` 圆形 `i` 或琥珀色 `!`，点击弹出 Popover 查看来源、路径、覆盖说明与辅助动作，按 `Esc` 或点外部关闭。 |
| `gpc-reset` | 全局单项还原（方案 A）。未传 `onReset` 时不渲染任何元素；传入 `onReset()` 时在标签左侧显示 `5px` 主题点，悬停/聚焦原位切换为 `14×14` SVG 箭头，点击清除该字段覆盖并放弃草稿。外置按钮可用 `for="控件ID"` 关联输入。 |
| `gpc-tag` | 用 `label` 或元素内的文本显示对象类型、数据来源。 |
| `gpc-locate` | `label` 是可见目标名。点击或键盘激活后调用 `onLocate()`，由宿主打开对应对象并管理焦点。 |
| `gpc-count` | 用 `value` 或元素内的文本显示数量，包括 `0`。可用 `label` 补充读屏名称。 |
| `gpc-remove` | `label` 要写清操作对象，例如「从本图移出『主推产品』」。激活后调用 `onRemove()`。 |
| `gpc-filter-chip` | `label` 显示一个条件，例如「苹果销量 ≥ 50」。`ariaLabel` 可设为「移除苹果销量筛选」。激活后调用该条件的 `onRemove()`。 |

四个动作控件支持 `disabled`、`ariaLabel` 和 `title`。只读标签及计数使用文本语义。相同名称的序列分别绑定自己的 ID。按键、焦点和点击由内部原生按钮处理。

```js
import '@glacier/config-panel-controls/inspector';

const field = document.createElement('gpc-field-label');
field.config = { label: '内半径', unit: '%', source: '画法默认' };
const number = document.createElement('input');
number.type = 'number';
number.slot = 'control';
number.value = '40';
field.append(number);
document.querySelector('aside').append(field);
```

在 React 中，可以用原有 `PanelField` 传递 `control="gpc-filter-chip"` 和 `config`。Alpine 与原生 DOM 可直接给元素的 `config` 属性赋值。元素的文本、回调和禁用状态由宿主传入，样式使用同一套主题变量。[颜色控件与主题](controls.md) · [实例接线](../examples/inspector.js)

43218 的环图由图族校验内外半径。统计图点「苹果销量」时按系列 ID 打开映射，点垃圾桶只移出当前图的系列。数据弹窗使用原表格编辑器的按列筛选；关掉一个条件时该列之外的条件继续生效。[统计图工作台](http://127.0.0.1:43218/#config) · [占比工作台](http://127.0.0.1:43218/composition/#config)
