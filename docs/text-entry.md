# 搜索输入与多行文本

导入 `@glacier/config-panel-controls` 后，给元素的 `config` 属性赋值。React 宿主用 `PanelField` 传入相同的配置。[可操作实例](../examples/text-entry.html)

## 搜索输入

`gpc-search` 接受 `label`、`placeholder`、`value`、`disabled` 和 `onChange(text)`。工具栏中已有字段说明时，可在元素上加 `compact` 收起可见标签。`label` 始终是输入框的无障碍名称。

```js
import '@glacier/config-panel-controls';

const search = document.querySelector('gpc-search');
function filter(value) {
  search.config = { label:'搜索图片', placeholder:'搜索名称或路径', value, onChange:filter };
  for (const image of document.querySelectorAll('figure')) {
    image.hidden = !image.textContent.toLowerCase().includes(value.trim().toLowerCase());
  }
}
filter('');
```

每次编辑向宿主传原始字符串。中文组词在确认后触发。有关键词时，焦点在输入框或「清空关键词」按钮上，按 Esc 都会清空关键词并聚焦输入框。点击清空按钮的效果相同。宿主保留图片格式、候选图片、列筛选和勾选行。关键词已空时，再按 Esc 由外层弹窗处理。

## 多行文本

`gpc-multiline` 的 `value` 是当前显示的草稿。宿主通过 `onDraft(text)` 接回每次输入，并把新草稿传回控件。回车插入换行，失焦保留草稿。宿主通过 `apply`、`reset` 分别提供按钮的 `label`、`run(text)` 和可选的 `disabled`。仅点按钮才调用对应动作。

```js
const field = document.querySelector('gpc-multiline');
const card = document.querySelector('.card');
let applied = card.style.backgroundImage;
function edit(value, error = '') {
  field.config = {
    label:'当前层 CSS', code:true, value, error, onDraft:edit,
    apply:{label:'应用到当前层', disabled:value === applied, run(text) {
      if (!CSS.supports('border-image-source', text) || text.trim() === 'none') {
        edit(text, '请输入一层有效的 CSS 填充。'); return;
      }
      card.style.backgroundImage = applied = text;
      edit(applied);
    }},
    reset:{label:'放弃草稿', disabled:value === applied, run:() => edit(applied)}
  };
}
edit(applied);
```

`rows` 默认 5 行，`code:true` 使用等宽字体。可传 `status`、`hint`、`error` 和 `placeholder`。错误会显示在字段下方，并关联到输入框。`disabled` 同时禁用输入和按钮。控件只传文本，解析、校验、异步执行和保存由宿主负责。

统计图把草稿按实例和行为保管。「恢复样例」只回填示例文本。「执行高亮分类」才按组件合同读取 `{"CATEGORY":"3月"}` 并显示返回值。[行为实例](../examples/text-entry.html#request)
