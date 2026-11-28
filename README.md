# config-panel-controls

配置面板共享的浏览器控件。原生 DOM、Alpine 和 React 可以在自己的侧栏里使用同一个取色器。控件管理输入、预览和校验。宿主决定字段对应哪个系列以及怎样更新图表。保存 ECharts 通用外观时，宿主必须使用[唯一保存入口](../ui-component/AGENTS.md#echarts-通用外观的唯一保存入口)。

## 运行设计实例

需要 Node.js 22 或以上。在仓库根运行以下命令，打开 [颜色与填充实例](http://127.0.0.1:43230/)。

```sh
npm ci
npm start
```

在「背景图片与缩略图」实例中，点「更换」会先看到当前图片的同格式资源。应用图片后可调缩放、位置和平铺。点「图表类型」的缩略图立即切换画法。[打开实例](http://127.0.0.1:43230/examples/image-gallery.html) · [三个控件的接入说明](docs/image-gallery.md)

左侧选择控件，中间预览，右侧编辑。「按项配色」可单独给「轨道交通」指定蓝色。「分档色阶」可以改分界、查看每档格数，或只改其中一档的颜色。「渐变色标」可拖动色标，「填充图层」可将纹理移到渐变之上。[分档色阶实例](http://127.0.0.1:43230/examples/index.html#bands) · [实例代码](examples/gallery.js) · [设计说明](docs-design/color-fill.md) · [可独立打开的交互设计原稿](docs-design/paint-controls.html)

「色带选择」把所有色带放在同一份列表里。点「新建色带」直接编辑名称和色标，点「创建」加入列表。点一行立即选用，点行尾「⋯」可编辑、复制或删除。已选配色保留到下次选用。[试用选择器](http://127.0.0.1:43230/examples/index.html#ramp-picker) · [接入说明](docs/controls.md#色带选择器)

「色带编辑」打开一条色带。可以修改名称、拖动色标、输入位置和不透明度，或在「更多操作」里反转。点「保存」后，刷新还可继续编辑。[试用色带编辑器](http://127.0.0.1:43230/examples/index.html#ramp) · [接入说明](docs/controls.md#色带编辑器)

「分类调色板」编辑一组按顺序使用的颜色。拖动色块或输入序号可换序，调整单色时能看到环图和图例一起预览。点「保存」后，刷新可找回名称和配色。[试用分类调色板](http://127.0.0.1:43230/examples/index.html#palette) · [接入说明](docs/controls.md#分类调色板编辑器)

「默认配色」直接显示色块。点色块改一种颜色，点当前配色名称换整套。预设列表右上角的「管理」可以新建、编辑、复制和删除预设。[试用调色板选择器](http://127.0.0.1:43230/examples/index.html#palette-picker) · [接入说明](docs/controls.md#调色板选择器)

区域销售额、矩阵格值和地理热度如何共用色阶编辑器，见[三个场景的对照、控件设计与验收](docs-design/color-scales.md)。

[标签、提示与单项操作实例](http://127.0.0.1:43230/examples/inspector.html)包含八项控件。可在环图、双轴图、CSS 卡片之间切换字段示例，试用输入校验和单项还原。序列示例可以定位映射、移出和撤销。筛选示例按列显示或撤掉条件。[八项控件接入说明](docs/inspector.md)

[数值、文字与选择实例](http://127.0.0.1:43230/examples/inputs.html)可试用数字、开关、单行文本、枚举下拉和分段单选。把折线线宽改为 `7 px`，再选虚线。单独还原线宽后，虚线会保留。组件面板、ECharts Canvas 和 HTML/CSS Canvas 三个示例各自保存设置。[五种输入的接入说明](docs/input-controls.md)

[组合配置实例](http://127.0.0.1:43230/examples/composite.html)可试用范围输入、带单位或特殊值的输入、二维坐标与对齐。例如把柱宽从数值 `60` 改为字符串 `"60%"`，可直接比较两次生效的像素宽度。各示例分别保存字段覆盖。[三种组合的接入说明](docs/composite-inputs.md)

四周留白用 `gpc-insets`。向内拖动左边短柄可增大左留白，松手后保存。勾选「四边联动」，再输入 24.5，四边会一起变成 24.5 像素。[拖动实例](http://127.0.0.1:43230/examples/insets.html) · [控件接线](docs/composite-inputs.md#四周留白)

HTML/CSS Canvas 和地图面板共用 `gpc-stroke` 编辑线宽、线型和颜色。[描边设置接线](docs/composite-inputs.md#描边设置)

搜索框清空关键词后保留格式、列筛选和勾选。多行文本支持换行、草稿、显式应用或执行。可切换图片库、出行方式数据表、当前层 CSS 和统计图行为参数。[可操作实例](http://127.0.0.1:43230/examples/text-entry.html) · [两个字段的接入说明](docs/text-entry.md)

## 在宿主中使用

原生 JSON 编辑器提供单独的子入口。在实例中改三月订单可同时预览柱线，切换到 GDMP 可查看和复制整表。[原生 JSON 编辑实例](http://127.0.0.1:43230/examples/json-editor.html) · [接入说明](docs/json-editor.md)

运行 `npm pack`，将生成的 tgz 放入宿主的 `vendor/`。用 `npm install ./vendor/<包文件名>` 安装实际版本，一并提交包和宿主 lockfile。包里的浏览器模块包含 Lit 和控件样式。原生 DOM 入口直接登记自定义元素。React 入口使用宿主已有的 React 16.8 或以上版本。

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

| 宿主 | 共用控件的接法 | 值由谁保存 |
| --- | --- | --- |
| HTML/CSS Canvas 接入示例 | 背景与文字的纯色、线性和径向渐变可嵌入 `gpc-fill`。多层背景先选层，再编辑这层的颜色、方向或半径 | Canvas 将图层顺序、色标和方向组合成原有的 CSS 声明 |
| ECharts Canvas 接入示例 | 原有双轴图选中「转化率」后，把折线颜色交给 `gpc-color`。热力图可给 `gpc-color-scale` 传原色带和数值范围 | 原图编辑器将改动写入所选图的对应字段，例如 `series[1].lineStyle.color` |
| Component 配置面板 | 43218 的统计图和占比图共用外观面板。系列色和分类色用 `gpc-color`，统计图的柱体和面积填充用 `gpc-fill` | 控件通过回调交付颜色或填充值。宿主把通用外观的原生字段提交给 `PATCH /api/chart-appearance`。[通用外观模块开发基线](../echarts-canvas/docs/通用外观模块开发基线.md) |

`src/color/` 按颜色与填充领域组织基础输入和组合控件。`src/shared.js` 提供字段外观、主题和列表共用操作。`adapters/react.js` 把配置传入同一个浏览器元素。`examples/` 管示例数据、预览图和 CSS 的组合。新配置领域在 `src/` 下另设目录，通过 `src/index.js` 公开。控件新增用例可直接加入实例页。[控件的字段与回调](docs/controls.md)

`npm test` 使用本机 Chrome 验证输入、取消、单项配色、色标和图层。解包安装后，也可用 `node node_modules/@glacier/config-panel-controls/scripts/serve.mjs` 直接运行包内实例。`PORT` 可指定端口。
