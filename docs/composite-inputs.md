# 组合配置

导入 `@glacier/config-panel-controls` 后，创建相应的浏览器元素，给它的 `config` 属性传入配置。React 宿主也可使用同包的 `PanelField`。宿主负责读取生效值、保存覆盖，并在数据变化时给同一个元素传入新配置。[运行实例](../examples/composite.html) · [十个实例的接线](../examples/composite.js)

| 元素 | 组合的基础控件 | 实际用途 |
| --- | --- | --- |
| `gpc-range` | 两个数字框，或两个带解析规则的文本框，共用一处错误提示 | 环图的内外半径、坐标轴上下限、缩放起止和 CSS 宽度约束 |
| `gpc-typed-value` | 数字 + 可切换单位（`px`/`%`）、文本框加快捷值，或分段单选加数字框 | CSS 宽度、ECharts 柱宽与间距、布尔值或数值类型的平滑度 |
| `gpc-position` | 两个数字框或两组分段单选 | 绘图区圆心、舞台坐标和图例水平／垂直位置 |
| `gpc-insets` | 四个数字框与四条可拖动的边 | 调整矩形四边的像素留白 |
| `gpc-stroke` | 2 行紧凑描边：颜色与可展开透明度 + 线宽/线型及分边线宽弹层 | HTML/CSS Canvas 的边框、ECharts 地图的区域边界 |
| `gpc-corners` | 1 行统一圆角输入 + 行尾 2×2 四角弹层（支持数值、CSS 文本或原生输入插槽） | HTML/CSS Canvas 圆角、ECharts 容器/卡片/提示框圆角 |
| `gpc-typography` | 字体、字号、颜色、字重和字形（按传入项动态裁剪） | ECharts 默认文字、主副标题、图例、轴标签及 HTML/CSS 文字排版 |
| `gpc-box-position` | 3×3 九宫格快捷锚点与可折叠四边精确边距 | ECharts 标题、图例、色阶及定位盒的二维锚点与边距 |

## 文字排版

给 `gpc-typography.config` 按需传入 `fontFamily`、`fontSize`、`color`、`fontWeight`、`fontStyle` 中任意子集。未传的项不渲染，每项独立承接基础控件的 `value`、`onChange`、`onPreview`、`onReset`、`resetAriaLabel` 与 `info`（遵循全局方案 A）。默认字重与字形表由 `typographyFontWeights`、`typographyFontStyles` 导出，宿主也可覆写 `options`。切换编辑对象时更换 `target`，丢弃未提交的草稿。

## 盒定位

给 `gpc-box-position.config` 传入 `label`、`value: { horizontal, vertical }`、`onChange({ horizontal, vertical })`、可选 `onReset` / `summary` / `customOffset`，以及可选的 `edges: { left, top, right, bottom }` 四边 `gpc-typed-value` 配置。点击九宫格任一方位（`左上` 至 `右下`，顺序由 `boxAnchorPositions` 导出）一次提交双向锚点。传 `compact: true` 时切换为单行紧凑布局（左侧标签与方位读数、右侧 3×3 九宫格），不渲染 `精确边距` 折叠区。任一边存在 `onReset` 时，折叠行摘要右侧自动显示 `5px` 主题色圆点提示。

## 描边设置

给 `gpc-stroke.config` 传入 `width`、`line`、`color` 三项。每项沿用基础控件的 `value`、`onChange` 和可选的 `onReset`。线宽和颜色支持 `onPreview`。线宽输入后回车或失焦提交，Esc 恢复。默认宽度单位是 px，默认线型是实线、虚线和点线。切换编辑对象时更换 `target`，丢弃前一对象的输入草稿。

```js
stroke.config = {
  target: instanceId,
  width: {value: 1.5, onPreview: previewWidth, onChange: saveWidth},
  line: {value: 'dashed', onChange: saveType},
  color: {value: '#336699', onPreview: previewColor, onChange: saveColor}
};
```

需要行内百分比时，另传 `opacity` 的 `gpc-opacity` 配置。控件会自动把透明度合成到颜色色块的 `previewFill` 上，并以等高轻底色胶囊显示百分比；点开胶囊展开无标签棋盘格透明轨道。`color.disabled` 和 `opacity.disabled` 分别控制颜色和透明度。宿主把透明度写回该颜色。CSS 宿主通过 `width.edges` 提供一边或四边的文本输入配置：单边直接行内编辑；多边时行内显示分边摘要，点击行尾入口在 2×2 弹层中编辑各边，`focusWidth(property)` 会自动展开弹层并聚焦对应边。`line.options` 可以增加双线等 CSS 线型。源码定位、属性详情和原始 CSS 输入（`slot="color-value"` 将无缝嵌入颜色胶囊内）通过插槽接入。[描边验收示例](http://127.0.0.1:43230/examples/color-showcase.html#stroke)

## 四角圆角

给 `gpc-corners.config` 传入 `all`（统一圆角字段配置）与 `corners`（4 个角配置：`top-left`、`top-right`、`bottom-left`、`bottom-right`），可选 `linked`、`onToggleLinked(nextLinked)`、`unit`、`presets`（`{ label, active, disabled, onSelect }`，`presetsPlacement: 'popover' | 'inline'`）与 `target`。默认占 1 行，点击行尾四角按钮弹出 2×2 浮层编辑各角；传 `linked: false` 时行内展示四角摘要（空值项可选用 `fallback` 展示生效回退值）。每个角字段支持纯数值（`format: 'number'`）、数字加可切换单位（`format: 'number-unit'` / `units`）、CSS 文本或具名插槽（`slot="all"`、`slot="top-left"` 等）。调用 `focusCorner(keyOrProperty)` 在联动模式下直接聚焦统一输入框，独立模式或指定单角时自动展开弹层并聚焦对应角。

## 四周留白

将矩形的实际 `width`、`height` 和四边生效的像素值 `value: { top, right, bottom, left }` 传给同一个元素。宿主可以提供状态文字 `modeLabel` 和矩形名称 `areaLabel`，以及可还原的边名数组 `resettable`。[完整接线](../examples/insets.js)

用 `minContentSize` 指定四边留白之间至少保留的宽高，默认各为 1 像素。例如矩形宽 100、右留白 20、最小内容宽 40 时，左留白最大为 40 像素。拖动、键盘、数字输入和四边联动都使用这个限制。

拖动调用 `onPreview(changes, before)`，松手调用一次 `onChange(changes, before)`。两者收到的 `before` 都是开始时的四边数值。预览结束、取消或控件移除时，`onPreview()` 让宿主恢复已提交的显示。数字输入回车或失焦提交。焦点在拖柄上时，方向键移动 1 像素，Shift 加方向键移动 10 像素，Esc 撤销拖动。

独立调整只传一边，例如 `{ left: 32 }`。打开联动后，下一次编辑传四个相同的值。点击「还原左边」只调用 `onReset('left')`。宿主写入或删除覆盖后，传回新的生效值即可。

## 分别保存两个字段

`fields` 按顺序传入两个字段。每个字段提供稳定的 `key`、`label` 和 `value`，可以传入基础控件的单位、范围和选项。数字是默认类型。`kind: 'segments'` 使用分段单选，`kind: 'typed'` 使用可解析文本。整个组合可传 `disabled` 和 `hint`。

```js
const radius = document.createElement('gpc-range');
sidebar.append(radius);
function render(style) {
  const fields = [['innerRadius', '内半径', 40], ['outerRadius', '外半径', 74]].map(
    ([key, label, defaultValue]) => ({ key, label, defaultValue, unit: '%',
      min: 0,
      value: style[key] ?? defaultValue, resettable: Object.hasOwn(style, key) })
  );
  radius.config = {
    label: '半径范围', fields,
    validatePair: (inner, outer) => inner < outer ? '' : '内半径须小于外半径。',
    onChange: (key, value) => saveField(key, value),
    onReset: key => removeOverride(key)
  };
}
```

`saveField` 和 `removeOverride` 是宿主的方法。单项还原前，范围控件取这一端的 `defaultValue`，与另一端的生效值一起校验。错误留在字段旁，预览和存储保留上一次有效值。`validatePair` 可省略，例如 CSS 最小、最大宽度可以相等，也可分别采用 px 和百分比。

圆心传入两个百分比字段，并用 `hint` 写明左上角为原点，X 向右，Y 向下。图例的两组字段传 `options`，例如 `{left:'左', center:'中', right:'右'}`。宿主将所选方向写到对应轴，只清除该轴原来的位置覆盖。

## 让宿主决定值的类型

```js
const width = document.createElement('gpc-typed-value');
sidebar.append(width);
width.config = {
  label: '柱宽', value: option.barWidth, presets: ['24', '60', '60%'], showType: true,
  parse: raw => raw.endsWith('%') ? raw : Number(raw),
  validate: v => v === undefined || (Number.isFinite(v) && v >= 0) ||
    (typeof v === 'string' && /^\d+(?:\.\d+)?%$/.test(v)) ? '' : '柱宽可填非负数值或百分比。',
  onChange: saveWidth, onReset: hasOverride ? removeWidthOverride : undefined
};
```

快捷值填入草稿，回车或失焦提交，Esc 放弃。解析器接收去掉首尾空白的文本，可返回原字符串、数值或布尔值，也可抛出错误并提供提示。空输入按 `undefined` 校验和清除覆盖。数值 `0` 有效。原图柱宽 `60` 表示 60 像素，`"60%"` 表示类目槽宽的六成。CSS 宿主可以将 `"240px"`、`"60%"`、`"auto"` 作为字符串写回。

Canvas 的字号和宽度由宿主实时预览。把文本 `input` 放入默认插槽，传入字符串 `value`、`presets` 和可选的 `placeholder`、`disabled`、`invalid`。输入框保留自己的标签、ID 和提示。聚焦调用 `onStart()`，输入或点快捷值调用 `onPreview(raw)`。回车或失焦调用 `onFinish(true)`，Esc 调用 `onFinish(false)`。宽度设置 `keepFocusOnError: true`，输入无效时可按回车继续修改。宿主回传草稿或还原后的值，负责 CSS 校验、历史和文件保存。例如宽度 `60%` 在 400px 的父容器里可生效为 240px。

平滑度传 `format: 'boolean-number'` 和 `number: { label:'系数', min:0, max:1, increment:0.05, defaultValue:0.35 }`。关闭写入 `false`，开启写入 `true`，指定系数写入数值。加减按钮每次调整 0.05，也可以直接输入 0.37。输入数值 0 和选择关闭会得到两种不同的类型。

数字加单位切换传 `format: 'number-unit'`（或直接传 `units`）。每个单位可写字符串（如 `'px'`、`'%'`）或对象 `{ value, label, suffix, asNumber, min, max, step, placeholder }`：设置 `asNumber: true` 时该单位提交 JS 数值（适配 ECharts `barWidth: 28` vs `'55%'`），否则提交带后缀字符串（适配 CSS `'24px'` vs `'50%'`）。点击单位按钮会在当前数值上切换单位并按新单位的 `min`/`max` 截断（或调用可选 `convertUnit(num, from, to)`）；当前为空值时仅切换目标单位并聚焦输入框。输入框支持直接键入带单位文本（如 `55%` 自动切到 `%`）、上下方向键微调（按住 Shift ×10）、Esc 撤回草稿与方案 A `onReset`。
