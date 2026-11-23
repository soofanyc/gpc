# 颜色与填充控件

给元素的 `config` 属性赋一个新对象即可更新控件。控件向宿主回传新值，宿主接受后再传回 `value`。可以在同一个文档里创建多个同类控件。调用 `remove()` 会释放取色浮层的监听，React 卸载时执行相同的清理。

| 元素 | 输入 | 用户操作与回调 |
| --- | --- | --- |
| `gpc-color` | `label, value, format`。`hex` 接受三位或六位 HEX，回传六位小写。`css` 接受 CSS 色值和当前宿主的主题变量 | 点色样取色，支持色相、饱和度、明度、快捷色和 CSS 不透明度。文本回车或失焦提交。浮层应用触发 `onChange(value)`，Esc、取消或点外部放弃草稿 |
| `gpc-item-colors` | `items: [{id,label,color,overridden,source?}]`。`color` 是宿主算出的有效单色。可传 `selectedId, onSelect(id)` | 内部共用单色输入。修改调用 `onChange(id,color)`，还原调用 `onReset(id)`。同名项由各自 ID 区分 |
| `gpc-fill-mode` | `value` 为 `solid` 或 `gradient` | 选择纯色或渐变调用 `onChange(mode)`。CSS 宿主维护几何参数，图表宿主维护 ECharts 渐变对象 |
| `gpc-opacity` | `value` 为 0–100，0 完全透明 | 拖动滑块预览，释放或确认数字后调用 `onChange(percent)`。宿主决定是改变色值的 alpha，还是把百分比换算为面积的 `opacity` |
| `gpc-palette` | `value: string[]`、`presets: [{id,label,colors}]`。`editable` 开启增删、排序和逐色输入，`ramp` 使预设显示为连续色带 | 返回新的颜色数组。离散色板按顺序分给分类，单项覆盖仍由宿主保存。清空覆盖可提供 `onReset()` |
| `gpc-gradient-stops` | `value: [{offset,color}]`，至少两项。位置按 0–1 传入，界面用百分数 | 点选、拖动、增删，方向键每次移动 1%，Shift 加方向键移动 10%。返回按位置排序的新数组，色标复用单色和不透明度控件 |
| `gpc-color-scale` | `value: {min,max,show,colors}`。传 `presets` 开放色组选择，省略时展示宿主原色带 | 修改调用 `onChange(next,field)`，`field` 为 `min`、`max`、`show` 或 `colors`。需要 `min < max` |
| `gpc-fill-layers` | `value: [{id,label,preview,visible,...}]`，第一层在最上方。传 `selectedId` 和可添加的 `kinds: [{id,label}]` | 点行调用 `onSelect(id)`，添加调用 `onAdd(kind)`。拖动手柄、上移、下移、显隐或移除调用 `onChange(layers)`。拖动排序后选中刚移动的层。图层附带的宿主字段随原项保留 |

单色的 `onPreview(value)` 可用于临时预览，取消时回传打开前的值。应用时先结束临时预览，再调用 `onChange`。宿主切换编辑对象时，应按对象 ID 挂载控件并绘制新选区。控件卸载或收到新色值时会丢弃旧草稿。单项配色的预览参数为 `(id,color)`。不透明度、色板和渐变色标可传各自值形状的 `onPreview`。还原由宿主移除对应覆盖，再把继承所得的值传回来。输入非法时显示字段错误，宿主不会收到写入。原图带渐变时，可传 `value: null, previewFill: 'linear-gradient(…)'`，由用户确认「改为单色」。

`categoricalPresets` 和 `continuousPresets` 提供实例用的三套离散色板和三套连续色阶。CSS 宿主可以用 `readColor(text, 'css', element)` 取得 `{value,hex,alpha}` 或 `null`，再用 `withAlpha(parsed, percent)` 指定绝对不透明度。支持 CSS 相对颜色的浏览器会保留简单的 `var(--accent)` 引用。例如主题色原本为 50%，设为 80% 后，颜色继续跟随主题，不透明度为 80%。

样式封装在 Shadow DOM 中。宿主可以设置 `--gpc-surface`、`--gpc-subtle`、`--gpc-ink`、`--gpc-muted`、`--gpc-border`、`--gpc-accent` 和 `--gpc-tint`。已有工作台的 `--surface`、`--accent` 等变量也能直接继承。取色浮层使用浏览器 Popover API，可以跨过侧栏的滚动裁切。
