# 图片资源、背景设置与缩略图画廊

引入 `@glacier/config-panel-controls` 后，给元素的 `config` 属性赋值。宿主提供资源列表，接收用户选择，并将生效值传回控件。示例将卡片背景和图表放在同一个侧栏。[运行实例](http://127.0.0.1:43230/examples/image-gallery.html) · [实例接线](../examples/image-gallery.js)

| 用途 | 元素 | 宿主传入 | 用户操作的结果 |
| --- | --- | --- | --- |
| 在预览图中选一项 | `gpc-thumbnail-gallery` | `label`、`items`、当前 ID `value`。可传 `title`、`hint`、`renderPreview(item)` | 点击条目立即关闭。选择另一项时调用 `onChange(id)` |
| 选择或更换图片 | `gpc-image-picker` | `label`、资源 `items`、当前资源对象 `value` 或 `null` | 点击「应用」调用 `onChange(asset)`。传入 `onUpload(file, {width, height})` 后显示上传入口，传入 `onRemove()` 后显示移除入口 |
| 调所选背景层 | `gpc-background-image-settings` | `value: {size, position, repeat}`，值为单层 CSS 字符串 | `onChange(next, field)` 返回新值及修改的字段。宿主写回该层 |

三项均支持 `disabled`。同一个控件跟随不同选区时传 `scope`（例如卡片或图层 ID）。选区切换时关闭弹窗并丢弃候选。

## 图片从哪里来

宿主列出可选资源。每项有稳定的 `id`、显示名 `label` 和预览地址 `src`。可附带文件名或路径 `path`、MIME 类型 `type`、像素尺寸 `width` / `height` 或单独的缩略图 `thumbnail`。路径用于显示、搜索和判断格式；`src` 由宿主解析为浏览器可访问的地址。

每次打开弹窗，都从当前图片重新选择格式。替换 `coast.svg` 时先显示 SVG，应用 `port-coldchain.webp` 后下次先显示 WebP。JPG 与 JPEG 合并。新增图片及无法识别的格式默认显示「全部格式」。可以随时更换筛选，搜索名称或路径。

上传支持 SVG、WebP、PNG、JPEG、GIF、AVIF，每个文件最多 8 MiB。控件先解码图片生成候选。点击「应用」才把原始 `File` 和像素尺寸交给 `onUpload`，由宿主存储文件、刷新资源列表并传回选中的资源。异步回调失败时可重试。取消不会调用保存回调。单独编辑普通图片时使用同一个选择器，直接把选中资源绑定到 `img.src`。

## 从已有按钮打开

设置 `dialogOnly: true`，再由宿主按钮调用元素的 `open()`。配置可随选区更新，`close()` 可关闭正在打开的选择器。用 `onClose()` 清理宿主状态。设置 `filterOnOpen: false` 可先显示全部格式。异步读取资源列表时可用 `itemsStatus` 显示状态，更新 `items` 时保留当前 `scope`。背景的额外选项可以放进名为 `options` 的插槽。仍选用原图时，点「应用」可通过 `onApplyCurrent()` 提交这些选项。每项可用 `label` 显示文件名，用 `title` 提供悬停和读屏时的完整路径。

## 更换背景，保留当前布局

```js
import '@glacier/config-panel-controls';

function showLayer(layer, assets) {
  picker.config = {
    label: '背景图片', scope: layer.id, items: assets, value: layer.image,
    onChange(image) { saveLayer({ ...layer, image }); },
    onRemove() { saveLayer({ ...layer, image: null }); }
  };
  geometry.config = {
    scope: layer.id, disabled: !layer.image, value: layer.layout,
    onChange(layout) { saveLayer({ ...layer, layout }); }
  };
}
```

`picker` 和 `geometry` 是页面上的两个控件。`saveLayer` 是宿主的保存函数，写回选中层后再次调用 `showLayer`。例如 `{size:'96px auto', position:'25% 100%', repeat:'repeat-x'}` 表示宽 96 像素、高度等比、横向平铺。新图片默认不重复。选「自定义」时宽高均从「自动」开始，每边可单独改为 px 或 %。重新打开已有图片会显示保存的值。选单位再输入数字，一边设为自动可按图片比例计算。选择「填满」时只显示位置，换回其他缩放模式可继续调原有平铺方向。位置支持九个锚点及 X/Y 百分比。已有的复杂 CSS 位置会显示原值。多层背景可先用 `gpc-fill-layers` 选层。[填充图层实例](../examples/gallery.js)

输入宽高或百分比位置时，宿主可用 `onPreview(next, field)` 临时绘制背景。回车或失焦提交有效值，Esc 恢复已保存的尺寸或位置。例如输入 `120p` 后回车，宽度框会保留原文并提示可用单位，改成 `120px` 后即可提交。实例中的上传图片保留到本页关闭或刷新，内置背景、布局和画法保存在浏览器本地。

## 图表画法

每个画法提供 `{id,label,src}`，`src` 可指向现成缩略图。需要实时绘制时，传入 `renderPreview(item)`，每次返回一个新的 DOM 节点。在自定义元素的 `disconnectedCallback` 中释放图表实例。资源选择器同样支持这个回调，适合预览透明纹理的平铺效果。

```js
gallery.config = {
  label: '图表类型', title: '选择图表画法', value: instance.drawing,
  items: drawings, renderPreview: chartThumbnail,
  onChange(drawing) { updateInstance({ ...instance, drawing }); }
};
```

画法画廊支持方向键、Home、End、Enter 和 Escape。关闭弹窗后，焦点回到入口，读屏名称包含当前画法。示例使用 ECharts 5.4.3 绘制 12 种画法，ECharts 随示例单独打包。面板入口可独立加载。[画法与缩略图实现](../examples/image-charts.js)
