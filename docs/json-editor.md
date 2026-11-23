# 原生 JSON 编辑器

在「原图数据」打开 `dataset[0].source`，把三月订单从 `59` 改为 `67`，点「应用到图」查看两条系列的预览，再点「保存图表」。静态表在表格内编辑整表，GDMP 示例只读。示例数据保存在当前页内。[操作实例](http://127.0.0.1:43230/examples/json-editor.html) · [界面截图](../docs-design/native-json-editor.png)

## 接入

宿主安装本包和 `@glacier/content-view@0.1.1`。在打开 JSON 视图时加载子入口，它登记 `gpc-json-editor` 并复用 CodeEditor。控件自带样式。

```js
await import('@glacier/config-panel-controls/json-editor');
const editor = document.createElement('gpc-json-editor');
editor.config = {
  path: 'dataset[0].source',
  value: source,
  context: { label: '引用系列', items: ['订单量', '订单趋势'] },
  cleanLabel: '与原图一致',
  applyLabel: '应用到图',
  onApply(next) {
    const error = previewDataset(next); // 宿主校验所选数据节点并预览，失败时返回原因
    if (error) return error;
    closeDialog();
  },
  onCancel: closeDialog
};
dialogBody.append(editor);
```

| 字段 | 宿主提供的内容 |
| --- | --- |
| `value`、`path` | 当前可序列化的 JSON 值和面向用户的节点路径或表标识 |
| `context` | 可选的上下文标签和短文本列表。例如引用该数据集的系列，或本表的列数、记录数 |
| `readOnly` | 为 `true` 时保留选区、滚动和复制，只显示返回操作 |
| `onApply(next)` | 同步接收解析后的值。返回错误文字或抛出错误会保留原文。成功后由宿主更新预览或表格并关闭视图 |
| `onCancel()` | 点「取消」或在查找框关闭时按 Esc，放弃草稿并返回宿主。查找框打开时，Esc 只关闭查找并将焦点送回 JSON 编辑区 |
| `applyLabel`、`cancelLabel`、`cleanLabel` | 可选的应用按钮、返回按钮和初始状态文案 |

表格传入完整的 `{columns, rows}`，由原有 `readTable` 校验后写入一次。GDMP 传入当前快照和 `readOnly: true`，将 `cancelLabel` 设为「返回表格」，省略 `onApply`。

输入和撤销只修改草稿。`editor.dirty` 可用于宿主刷新前检查，语法错误的草稿同样可被保留。关闭会话时移除元素，打开另一份文档时传入新的值和路径。宿主负责弹窗以及返回时的焦点；在编辑区按 Ctrl/Cmd+S 会留在当前草稿。

颜色沿用宿主的 `--gpc-*` 或主题变量。可用 `--gpc-json-height` 指定代码区高度。普通输入和颜色控件可以继续从包根入口加载。
