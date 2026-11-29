# 颜色与填充控件

本文件说明 `src/color/` 下 17 个颜色与填充控件的字段与回调；目录分类与依赖边界见 [src/color/README.md](../src/color/README.md)，集中查看浅/深色样式与交互请打开 [集中展示与验收页](http://127.0.0.1:43230/examples/color-showcase.html)。跨类复用颜色与透明度轨道的描边控件 `gpc-stroke` 见 [组合配置 · 描边设置](composite-inputs.md#描边设置)。

`gpc-fill` 的 `value` 只含当前对象的覆盖。例如 `{paint:{mode:'solid',solid:'#336699',gradient:previousGradient},opacity:37.5}` 会显示纯色，并在切回时恢复原渐变。缺少 `paint` 或 `opacity` 时取宿主给定的原值。宿主把预览叠加到最新的已应用设置。修改柱宽时，待应用的颜色仍可见。取消、应用、换对象或移除控件都会结束这项预览。线性渐变改方向时更新起止坐标，径向渐变编辑色标时保留圆心和半径。

点快捷色即更新当前字段。拖动色板、色相或不透明度时实时预览，松手更新一次。手输色值或百分比，在回车或离开字段时更新。点 × 或外部保留已选颜色；按 Esc 撤回到打开时的颜色。点「原色」可恢复后继续试色。图表填充原本跟随画法默认色时，撤回后继续跟随，原有不透明度保持原值。在分档、色带或填充面板中，取色只改外层草稿，由外层的「应用」一次提交。独立字段由宿主决定保存时机。

传入 `swatches` 可显示当前对象的用色，`swatchLabel` 可指定来源名称。接入共享主题的面板从当前主题读取快捷色，其他宿主显示预设色。「最近使用」收录本页关闭取色器时保留的颜色。支持 CSS 的字段可调整小数不透明度。宿主用 `scope` 区分同名字段的不同对象。显示色由 CSS 声明或继承产生时，可提供 `onRestore()` 恢复打开时的声明或继承状态。

`gpc-fill` 的 `immediate: true` 让每次完成的填充编辑直接传给宿主。设置 `compact: true` 时，收起后只显示色样和填充类型，再次收起会撤销未应用的预览。单项还原由宿主的字段行提供。图层列表用 `preview` 显示有效填充，用可选的 `previewOpacity` 设置整体不透明度，1 表示完全不透明。

仅有颜色字段的宿主可传 `showOverallOpacity: false`。纯色和各色标仍可设置透明度。

背景和文字可直接在侧栏嵌入 `gpc-fill`。给 `config` 传 `{scope, fields}`，宿主继续管理草稿和保存。三种填充共用以下字段。

| `fields.type` | 设置 |
| --- | --- |
| `solid` | `color` 和 `opacity` 分别接收取色和透明度控件配置。使用 `color.swatchOnly` 时，宿主原值输入放在 `slot="value"`。可用 `collapseOpacity` 显示折叠后的百分比。 |
| `linear` | `angle` 用度数，输入或方向键提交。拖动方向柄调用 `onPreviewAngle(angle)`，松手调用 `onChange('angle', angle)`，Esc 调用 `onCancel()`。 |
| `radial` | `radial.center: [x,y]` 使用 `radial.unit`；圆形传一个数值半径，CSS 椭圆传两个含单位的半径，例如 `radii: ['85%', '64px']`。 |

渐变字段接收 `preview`（CSS 色样）、`stops`（色标控件配置）、`disabled` 及 `onChange(field,value)`。字段名为 `type, angle, x, y, r, rx, ry`。CSS 方向尚未解析成度数时，传 `angle: null` 和原值 `angleHint`。切换选区时按 `scope` 重新挂载。图表继续传入原生坐标，调整角度时保留中点、线段长度和坐标单位。

给元素的 `config` 属性赋一个新对象即可更新控件。控件向宿主回传新值，宿主接受后再传回 `value`。可以在同一个文档里创建多个同类控件。调用 `remove()` 会释放取色浮层的监听，React 卸载时执行相同的清理。

组合弹窗可用 `gpc-color` 的 `onValidityChange(valid)` 跟随色值草稿的校验结果，决定是否开放应用。

宿主已有 CSS 声明输入框时，给 `gpc-color` 传入 `swatchOnly: true`。字段内只显示取色按钮，`label` 提供按钮的读屏名称和弹窗标题，变更和撤回遵循同一套交互。

| 分类 | 元素 | 输入 | 用户操作与回调 |
| --- | --- | --- | --- |
| 基础 | `gpc-color` | `label, value, format`。`hex` 接受三位或六位 HEX，回传六位小写。`css` 接受 CSS 色值和当前宿主的主题变量 | 点色样取色，支持色相、饱和度、明度、快捷色和 CSS 不透明度。文本回车或失焦提交。完成选色触发 `onChange(value)`，拖动通过 `onPreview(value)` 预览，Esc 恢复打开时的值 |
| 基础 | `gpc-opacity` | `value` 为 0–100（0 完全透明）。可选 `hideLabel: true` 与 `color` 渲染无标签棋盘格彩色轨道 | 拖动滑块预览，释放或确认数字后调用 `onChange(percent)`。宿主决定改色值 alpha 或换算为独立 `opacity` |
| 基础 | `gpc-fill-mode` | `value` 为 `solid` 或 `gradient` | 选择纯色或渐变调用 `onChange(mode)`。CSS 宿主维护几何参数，图表宿主维护 ECharts 渐变对象 |
| 基础 | `gpc-item-colors` | `items: [{id,label,color,overridden,source?}]`。`color` 是宿主算出的有效单色。可传 `selectedId, onSelect(id)` | 列表与底栏单色编辑条合为一张卡片；默认项显示色值、覆盖项显示 `已改` 徽标与还原按钮、宿主来源显示描边标签。修改调用 `onChange(id,color)`，还原调用 `onReset(id)` |
| 基础 | `gpc-color-list` | `label, scope, value: string[]`。按位置选色，允许重复。可添加、移动和删除颜色，列表保留至少一项 | 每项用 `gpc-color`。预览调用 `onPreview(colors)`，完成编辑调用 `onChange(colors)`。可用 `onRestore()` 恢复打开取色器时的继承状态 |
| 基础 | `gpc-scale-strip` | `colors` 按低值到高值排列。连续色带的 `positions` 是每枚色标的百分比，`interpolation: 'srgb'` 可指定按 sRGB 插值。分档传 `mode:'bands'`，`positions` 是各内部分界的百分比。省略位置时等距显示 | 只读色样，可给单独使用的色样传 `label` |
| 填充 | `gpc-fill` | `label, scope, baseColor, baseOpacity, value`。可用 `groupLabel` 区分填充组，`scope` 标识编辑对象。原色支持单色或线性/径向渐变，原不透明度以百分数传入 | 展开色样后改色标或切换填充方式。拖动可预览，应用调用 `onChange(value)`，取消调用无参数的 `onPreview()`。颜色和整体不透明度可分别还原 |
| 填充 | `gpc-fill-geometry` | `type`（`linear`/`radial`）、`angle`、`radial`（`{unit, center, radii}`）、`preview`、`direction` | 线性模式支持在预览区拖动方向柄或输入角度；径向模式编辑圆心与半径。拖动触发 `onPreviewAngle(angle)`，确认触发 `onChange(field, value)`，取消触发 `onCancel()` |
| 填充 | `gpc-gradient-stops` | `value: [{offset,color}]`，至少两项。位置按 0–1 传入，界面用百分数。`colorContext` 可传原页面元素来读取 CSS 颜色，`displayColor` 可提供已解析色样 | 点选、拖动、增删，Esc 取消拖动预览。方向键每次移动 1%，Shift 加方向键移动 10%。返回按位置排序的新数组，色标复用单色与无标签透明轨道 |
| 填充 | `gpc-fill-layers` | `value: [{id,label,preview,visible,...}]`，第一层在最上方。传 `selectedId` 和可添加的 `kinds: [{id,label}]` | 点行调用 `onSelect(id)`，添加调用 `onAdd(kind)`。拖动手柄、上移、下移、显隐或移除调用 `onChange(layers)`。拖动排序后选中刚移动的层。图层附带的宿主字段随原项保留 |
| 调色板 | `gpc-color-palette-picker` | 已选调色板 `value`，可选列表 `palettes` | 从多套配色中点选一套，立即返回 `{id, label, colors}`。管理库使用分类调色板编辑器，支持撤销删除。[接口与示例](#调色板选择器) |
| 调色板 | `gpc-color-palette-editor` | 有序颜色数组 `value`，可选名称 `name` | 点选改色、调不透明度、增删和换序。保存时返回整条调色板。[接口与示例](#分类调色板编辑器) |
| 色带与色阶 | `gpc-color-ramp-picker` | 色带列表 `palettes`、已选色带 `value` | 点选返回色带副本，行内复制/编辑/删除与撤销删除返回更新后的列表。[接口与示例](#色带选择器) |
| 色带与色阶 | `gpc-color-ramp-editor` | 色标数组 `value`，可选名称 `name` | 统一尺标卡片编辑名称、端点/中间色标与透明度，一次保存。[接口与示例](#色带编辑器) |
| 色带与色阶 | `gpc-color-scale` | `value: {min,max,show,colors}`。传 `presets` 开放色组选择，省略时展示宿主原色带 | 修改调用 `onChange(next,field)`，`field` 为 `min`、`max`、`show` 或 `colors`。需要 `min < max` |
| 色带与色阶 | `gpc-scale-ramp` | `label, value, presets, onChange`，可选 `onReset`、`mode:'bands'`、`positions`、`compact` | 从预置色带中快速单选，点选调用 `onChange(colors, id)` |
| 色带与色阶 | `gpc-scale-bands` | `label` 为表名。`rows` 每项含区间文字 `range`、`gpc-color` 的 `color` 配置。传 `countLabel` 和各行的 `count` 显示命中数 | 每行独立取色，向外层草稿提交该档颜色。可在 `boundary-0` / `actions-0` 等具名插槽放分界输入与拆分合并按钮 |

给 `gpc-fill-layers` 加 `compact` 属性时，每行显示六点手柄、名称、显隐和删除图标。可传 `detail` 显示类型，传 `shape`（`circle`、`diamond`、`rect`、`pin`）显示色块形状。拖动或聚焦手柄后按 ↑、↓ 可排序，当前选区保留。行内删除通过 `onChange` 返回剩余图层，宿主按 ID 处理数据绑定和撤销。

给 `gpc-opacity` 提供 `onCancel(message?)` 时，输入有效的数字也调用 `onPreview(percent)`。输入无效时用原 `value` 撤回预览。按 Esc 恢复原值并调用 `onCancel()`。无效输入失焦时恢复原值并调用 `onCancel(message)`。提供 `onFeedback(message)` 可由宿主显示当前错误，消息清空时收到空字符串。预览期间继续传入上次应用值，提交后再更新 `value`。

多选出现混合值时，传入 `value: null` 和 `placeholder: '混合值'`。数字框留空，输入 0–100 中任意数值都可提交。

单色的 `onPreview(value)` 可用于临时预览，取消时回传打开前的值。应用时先结束临时预览，再调用 `onChange`。宿主切换编辑对象时，应按对象 ID 挂载控件并绘制新选区。控件卸载或收到新色值时会丢弃旧草稿。单项配色的预览参数为 `(id,color)`。不透明度和渐变色标可传各自值形状的 `onPreview`。还原由宿主移除对应覆盖，再把继承所得的值传回来。输入非法时显示字段错误，宿主不会收到写入。原图带渐变时，用 `fillPreview(nativePaint)` 取得色样，传入 `value: null, previewFill, initialColor`。`initialColor` 可以取第一枚色标。取消保留整条渐变，确认「改为单色」才提交纯色。没有显式颜色时，宿主可用 `placeholder` 标明来源。CSS 模式的快捷色和色相保留当前不透明度，包括 `37.5%`。

`gpc-scale-ramp` 接受 `label, value, presets, onChange`，可选 `onReset`。`value` 是当前颜色数组。每项预设含 `id, label, colors`，点选调用 `onChange(colors, id)`。`continuousPresets` 提供三套常用色带。传 `mode:'bands'` 可显示分档色块。`positions` 沿用 `gpc-scale-strip` 的百分比，`compact` 属性可将选项排成小卡片。

CSS 宿主可以用 `readColor(text, 'css', element)` 取得 `{value,hex,alpha}` 或 `null`，再用 `withAlpha(parsed, percent)` 指定绝对不透明度。支持 CSS 相对颜色的浏览器会保留简单的 `var(--accent)` 引用。例如主题色原本为 50%，设为 80% 后，颜色继续跟随主题，不透明度为 80%。

样式封装在 Shadow DOM 中。宿主可以设置 `--gpc-surface`、`--gpc-subtle`、`--gpc-ink`、`--gpc-muted`、`--gpc-border`、`--gpc-accent` 和 `--gpc-tint`。已有工作台的 `--surface`、`--accent` 等变量也能直接继承。取色浮层使用浏览器 Popover API，可以跨过侧栏的滚动裁切。

色标的色块、色值和位置百分比在同一行。点色块打开取色器，色值和位置可直接输入。

`gpc-gradient-stops` 可用 `opacityLabel: '透明度'` 指定所选色标的字段名。色标沿用 `gpc-opacity`，取色弹窗只编辑颜色。直接输入的 CSS 色值仍可包含 alpha。

设置 `compact` 后，`gpc-opacity` 将标签、滑杆、数值和百分号排在同一行。不同对象共用「透明度」标签时，用 `ariaLabel` 指明作用对象。`gpc-gradient-stops` 的 `compact` 同时用于色标透明度，并让「色标」标题和增删按钮并排。

ECharts 填充可保留一枚色标。打开后可编辑颜色、位置和不透明度。点「添加色标」会在较远的一端添加同色的第二枚。独立色标控件的 `minStops` 控制删除时保留的枚数，默认保留两枚，ECharts 填充保留一枚。

## 色带选择器

`gpc-color-ramp-picker` 用一个列表展示宿主传入的全部色带。点一行即可选用。点「新建色带」直接打开编辑器，可沿用默认名称或改名，调好色标后点「创建」加入列表。取消会丢弃草稿。悬停或聚焦条目时，行尾直接显示复制、编辑和删除图标；删除条目后弹出撤销条可立即恢复。[集中展示](http://127.0.0.1:43230/examples/color-showcase.html#ramp) · [单控实例](http://127.0.0.1:43230/examples/index.html#ramp-picker) · [列表截图](../docs-design/color-ramp-picker.png)

宿主传入 `palettes` 和 `value`。`palettes` 保持列表顺序，每条色带含唯一的字符串 `id`、名称 `label` 和按位置递增的 `stops`。色标沿用色带编辑器的格式。`value` 是上次选用的完整色带，初始可以为 `null`。列表为空时仍可新建。

```js
import '@glacier/config-panel-controls';

const picker = document.createElement('gpc-color-ramp-picker');
document.querySelector('aside').append(picker);
picker.config = {
  palettes: [{id: 'ocean', label: '海洋蓝', stops: [
    {offset: 0, color: '#a4dada'}, {offset: 1, color: '#334c89'}
  ]}],
  value: null,
  onPalettesChange(palettes) { picker.config = {...picker.config, palettes}; },
  onChange(value) { picker.config = {...picker.config, value}; }
};
```

`onPalettesChange` 返回改动后的整个列表。`onChange` 只在点选时返回一份独立副本，包含色带 ID、名称、各色标的位置和颜色。宿主分别保存并回传这两个值。编辑或删除库里的色带时，已选色带保留原来的色标。再选一次即可使用新版。

`label` 默认为「色带」。可传 `disabled` 停用控件，或用 `allowOpacity: false` 隐藏编辑器的不透明度输入。复用同一控件编辑不同对象时传 `scope`。切换对象或替换正在编辑的色标会关闭旧草稿。更新列表中另一条色带时可以继续编辑。方向键上下选行，回车选用，Esc 逐层返回。

## 调色板选择器

点色块打开共享取色器。调整时预览，点「完成」提交，Esc 撤销。点当前配色名称，选一行即可换整套。点「整理」可增删、移动或反转色块。[操作实例](http://127.0.0.1:43230/examples/index.html#palette-picker) · [预设列表截图](../docs-design/color-palette-picker.png)

单色取色复用 `gpc-color` 的 `confirm: true` 模式。给调色板传入当前图的有序颜色副本。控件只在用户确认时调用对应回调。

```js
picker.config = {
  scope: instanceId,
  value: { colors: currentColors },
  onPreviewColors: colors => previewChartPalette(colors),
  onColorsChange: colors => applyChartPalette(colors),
  onChange: preset => applyChartPalette(preset.colors),
  palettes: localPresets,
  onPalettesChange: presets => saveLocalPresets(presets)
};
```

`onPreviewColors()` 释放预览。省略 `onColorsChange` 时，控件只提供整套选择。使用 `scope` 标识当前对象。可传入宿主侧栏元素 `panel`，让选择、管理和整理界面在侧栏内展开。宿主在应用后传回新值，在保存图表时写入原生 `option.color` 数组。

预设用 `{id, label, colors}[]`。省略 `palettes` 使用内置的城市交通、ECharts 默认、复古、马卡龙四套配色。传入 `onPalettesChange` 后，列表右上角显示「管理」。编辑、复制和删除只更新库，重新点选才会更换图表配色。

## 分类调色板编辑器

`gpc-color-palette-editor` 编辑一条分类调色板。`value` 是至少含一种颜色的 `string[]`，元素按使用顺序排列。相同的颜色可以出现在多个位置。传入 `name` 时可一起改名，保存触发 `onChange(colors, name)`。省略 `name` 时只显示颜色，点「应用」触发 `onChange(colors)`。名称会去掉首尾空格。

```js
import '@glacier/config-panel-controls';

const editor = document.createElement('gpc-color-palette-editor');
document.querySelector('aside').append(editor);
function show(value, name) {
  editor.config = {value, name, scope: 'traffic', onChange: show};
}
show(['#31877a', '#567fb2', '#dba354'], '城市交通');
```

选中色块后可用同一个取色器调色相和不透明度。粘贴完整 CSS 色值会同时更新颜色和透明度。用左右按钮、拖动或 Alt 加左右方向键换序。加号在选中色之后插入同色，减号移除所选色，至少保留一色。反转按钮翻转整组。「更多操作」可输入排列序号或还原本次编辑。

宿主可用 `onPreview(colors)` 预览整组颜色，收到无参数的 `onPreview()` 时清除预览。编辑期间向 `value` 传上次提交值。取消、换 `scope`、替换宿主的值或名称、禁用或移除控件都会撤回预览。点「保存」或「应用」仅在有改动时提交一次。主题颜色失效时保留草稿，可更换颜色或恢复变量后再保存。ECharts 的宿主可将返回的颜色数组写入 `option.color`。

创建库条目时传 `mode: 'create'`，可以沿用打开时的名称和配色直接点「创建」。提供 `validateName(name)` 可检查重名，有效时返回空字符串。通过选择器编辑预设时，提交按钮显示「保存预设」。

使用外部按钮时，可给编辑器加 `dialog-only` 属性并调用 `editor.open()`。关闭弹窗会触发元素的 `close` 事件。[操作实例](http://127.0.0.1:43230/examples/index.html#palette) · [弹窗截图](../docs-design/color-palette-editor.png)

## 色带编辑器

`gpc-color-ramp-editor` 展示并编辑一条连续色带。传入至少两个 `{offset, color}`，按位置从小到大排列。首尾位置固定为 `0`、`1`，颜色均可修改。界面用百分数，例如位置 `37.125%` 对应 `offset: 0.37125`。颜色可用 HEX 或带透明度的 CSS 色值。

```js
import '@glacier/config-panel-controls';

const editor = document.createElement('gpc-color-ramp-editor');
document.querySelector('aside').append(editor);
function show(stops, name = '晚高峰') {
  editor.config = {
    name,
    scope: 'evening',
    value: stops,
    onChange: show
  };
}
show([{offset: 0, color: '#c2d8dd'}, {offset: 0.5, color: '#ac80b1'}, {offset: 1, color: '#88456f'}]);
```

传 `name` 时，点「保存」通过 `onChange(stops, name)` 一次提交改动。名称会去掉首尾空格，空名称会在输入框下提示。宿主可用 `validateName(name)` 返回重名提示，有效时返回空字符串。新建时传 `mode: 'create'`，允许直接点「创建」使用默认名称和色标。只编辑色标的宿主沿用 `label`、`value` 和 `onChange(stops)`。

需要预览时提供 `onPreview(stops)`，收到无参数的 `onPreview()` 时清除临时预览。换 `scope`、替换正在编辑的名称或色标、禁用或移除控件会撤回草稿。编辑中主题变量失效时，可以保留名称和色标位置，更换失效颜色或恢复变量后再保存。可用 `allowOpacity: false` 隐藏不透明度输入，改色时仍保留原透明度。

自定义入口可给编辑器加 `dialog-only` 属性，调用 `editor.open()` 打开弹窗，监听元素自身的 `close` 事件恢复焦点。

双击色带在该处插入色标。「＋」在相邻两枚色标的中间插入，插入色取自当前位置。方向键移动 1%，按住 Shift 移动 10%。「更多操作」可以反转、还原到打开时的色带，也可以逐个选中挨得很近的色标。拖动中按 Esc 撤销这次拖动，编辑中按 Esc 取消本次编辑。[操作实例](http://127.0.0.1:43230/examples/index.html#ramp) · [弹窗截图](../docs-design/color-ramp-editor.png)

## 图片与缩略图

共享画廊 `gpc-thumbnail-gallery` 可直接切换画法。`gpc-image-picker` 在画廊上提供图片筛选、上传和应用。`gpc-background-image-settings` 管理所选背景层的缩放、位置和平铺。[数据与回调](image-gallery.md)
