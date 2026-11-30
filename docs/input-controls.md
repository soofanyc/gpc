# 数值、文字与选择

导入 `@glacier/config-panel-controls`，创建下表中的自定义元素，给它的 `config` 属性传一个对象。每次外部值变化时，更新同一个元素的 `config`。五种控件都接受 `label`、`value`、`disabled` 和 `onChange(next)`。宿主需要单项还原时提供 `onReset()`。按钮的读屏名称是「字段名，自动（默认）」。[可操作实例](../examples/inputs.html) · [实例的接线代码](../examples/inputs.js)

| 控件 | 传入和返回的值 | 输入行为 |
| --- | --- | --- |
| `gpc-number` 数字 | 有限数值，清空为 `undefined` | 手输默认接受小数。`increment` 单独设置加减按钮的增量。整数字段可设 `step: 1`。可用 `onPreview(value)` 临时显示有效输入，回车或失焦提交，Esc 恢复原值。范围、步长及 `validate(value)` 校验通过后才写回 |
| `gpc-slider` 范围滑杆 | `min`–`max` 范围内的有限数值 | 线性进度轨道加右侧紧凑数字胶囊，支持 `min`、`max`、`step`、`unit`、`defaultValue`、`compact` 与 `onReset()`。拖动或输入有效值调用 `onPreview(value)`，释放、回车或失焦调用 `onChange(value)`，按 `Esc` 或失焦遇到超界值调用 `onCancel(message?)` 撤回预览 |
| `gpc-switch` 开关 | 布尔值 | 点击或按空格立即写回。宿主按该值决定关联字段的可用状态 |
| `gpc-text` 单行文本 | 字符串，含空字符串 | 若传入 `onPreview(text)`，输入时可预览。回车或失焦提交，Esc 用已保存的文字恢复预览 |
| `gpc-select` 枚举下拉 | 字符串选项值 | 全局标准单选下拉（不得散落手写原生 `<select>`）。触发器严格单行省略（`30px`）+ 单一 SVG 箭头；点击与键盘通过原生 Popover API 弹出样式一致的选项列表，支持主/副文案分栏、`lineSample: true` 线型小样与完整读屏/无障碍语义 |
| `gpc-segments` 分段单选 | 字符串选项值 | 同组仅一个值。Tab 进入当前选项，方向键改变选择。可用 `disabled` 与 `hint` 同时保留原选择并说明禁用原因 |
| `gpc-font-family` 字体族 | CSS 字体族字符串（支持完整回退栈） | 触发栏按当前字体渲染主字体名；弹出列表分组展示安全预设（`fontFamilyPresets`），悬停通过 `onPreview(family)` 实时预览、点选或回车输入自定义字体栈调用 `onChange(family)`、`Esc` 经 `onCancel()` 撤回，未命中预设的原稿自定义栈自动置顶保留 |

两个选择控件的 `options` 可以是 `{ solid: '实线', dashed: '虚线' }`，也可以是有序列表 `[{ value: 'left', label: '左' }]`。列表项可以单独设置 `disabled`。下拉用于较多或较长的选项。两三个短选项可直接使用分段单选。

## 把线宽写回所选系列

复用同一个输入框切换系列时，把系列 ID 传给 `scope`。切换会撤回上一系列的草稿、预览和错误，即使两边的线宽相同。宿主删除覆盖值后重新取画法默认值。

```js
import '@glacier/config-panel-controls';

const widthField = document.createElement('gpc-number');
document.querySelector('aside').append(widthField);

function showWidth(seriesId, defaultWidth, override, saveWidth) {
  widthField.config = {
    scope: seriesId, label: '线宽', value: override ?? defaultWidth,
    min: 0, increment: 0.5, unit: 'px',
    onChange: saveWidth,
    onReset: override === undefined ? undefined : () => saveWidth(undefined)
  };
}
```

线宽允许手输非负小数。示例中的加减按钮每次调整 0.5 px。数字 `0`、开关 `false`、空文本都是有效值。数字清空或点还原时也会调用 `validate(undefined)`。例如，环图的宿主用默认内半径与当前外半径比较，返回空串表示通过，返回文字则显示错误并保留上次有效配置。图表标题的宿主可用 `onPreview` 更新当前图，用 `onChange` 保存本实例并回传新值。

## 保留宿主已有的输入节点

数据映射用带分组的原生 `select`，序列重命名还需要定位现有输入框。在创建 `gpc-select` 或 `gpc-text` 时可把原节点放入默认插槽，设置 `compact` 并在外层提供字段标签。原 `select` 继续由宿主更新选项、值和监听器。原文本框继续使用宿主设置的 ID 和焦点，文本的预览与提交仍由控件回调处理。

```html
<label>取数表
  <gpc-select compact>
    <select id="data-source" aria-label="取数表"></select>
  </gpc-select>
</label>
```
