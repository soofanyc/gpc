# 标签、提示与单项操作

浏览器中导入 `@glacier/config-panel-controls/inspector` 即可登记以下八个元素。包的主入口也会登记这些元素。和颜色控件一样，给 `element.config` 赋一个新对象即可更新，无须替换已聚焦的字段。控件继承共享主题变量。[可操作实例](http://127.0.0.1:43230/examples/inspector.html)

| 元素 | 输入和交互 |
| --- | --- |
| `gpc-field-label` | `label` 是字段名，`unit` 和 `source` 可选。把已有的原生输入放进 `slot="control"`，点字段名即可聚焦。外部输入可用 `htmlFor` 关联同一 DOM 树里的 ID。`slot="action"` 可放单项还原。 |
| `gpc-feedback` | `text` 是提示正文，`kind` 可选 `hint`、`readonly` 或 `error`。错误用 `role="alert"` 播报。宿主设置输入的 `aria-invalid` 并通过 `aria-describedby` 引用提示元素。 |
| `gpc-reset` | `label` 是字段名。传 `onReset()` 时显示按钮，宿主清除该字段的覆盖并传回生效值。外置按钮可用 `for="控件ID"` 关联同一 DOM 树中的输入控件。紧接在同名控件后的按钮自动关联。还原会放弃该字段的草稿。 |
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
