import '../dist/json-editor.js';
import { drawOrders } from '../dist/image-chart-demo.js';

const byId = id => document.getElementById(id);
const values = {
  chart: [['月份', '订单'], ['1月', 19], ['2月', 36], ['3月', 59], ['4月', 52], ['5月', 71]],
  static: {
    columns: [{ field: 'name', title: '方式', type: 'text' }, { field: 'value', title: '占比', type: 'number' }],
    rows: [{ name: '轨道交通', value: 34.2 }, { name: '公交', value: 28.5 }, { name: '步行', value: 18.4 }, { name: '自驾', value: 12.6 }, { name: '骑行', value: 6.3 }]
  },
  remote: {
    columns: [{ field: 'month', title: '月份', type: 'text' }, { field: 'apple', title: '苹果销量', type: 'number' }],
    rows: [39, 65, 59, 46, 70, 52, 48, 54, 58, 41, 37, 61].map((apple, i) => ({ month: (i + 1) + '月', apple }))
  }
};
let scene = 'chart', chart;
let saved = JSON.stringify(values.chart);
const dialog = document.querySelector('dialog');

function preview() {
  chart?.dispose();
  chart = null;
  const native = scene === 'chart', remote = scene === 'remote';
  byId('preview').hidden = false;
  byId('plot').hidden = !native;
  byId('source').textContent = native ? 'ECharts Canvas / 图中数据' : remote ? 'GDMP / 示例快照' : '静态数据 / 记录';
  byId('subject').textContent = native ? '月度订单' : remote ? '月度销量' : '出行方式结构';
  byId('open').textContent = remote ? '查看 JSON' : '编辑 JSON';
  byId('save').hidden = !native || saved === JSON.stringify(values.chart);
  byId('state').textContent = native && !byId('save').hidden ? '原图已预览，等待保存' : '';
  if (native) chart = drawOrders(byId('plot'), values.chart);
  const data = values[scene];
  const rows = native ? data : [data.columns.map(c => c.title), ...data.rows.map(row => data.columns.map(c => row[c.field]))];
  const table = document.querySelector('table');
  table.replaceChildren();
  for (const [i, cells] of rows.entries()) {
    const tr = table.insertRow();
    for (const value of cells) {
      const cell = document.createElement(i ? 'td' : 'th');
      cell.textContent = value ?? '';
      tr.append(cell);
    }
  }
}

function close() {
  if (dialog.open) dialog.close();
  byId('modal').replaceChildren();
  byId('inline').replaceChildren();
  preview();
  byId('open').focus();
}
function open() {
  const native = scene === 'chart', remote = scene === 'remote', value = values[scene];
  const editor = document.createElement('gpc-json-editor');
  editor.config = {
    value, path: native ? 'dataset[0].source' : remote ? 'monthly-sales' : 'columns · rows', readOnly: remote,
    cleanLabel: native ? '与原图一致' : '与表格一致', applyLabel: native ? '应用到图' : '应用 JSON',
    cancelLabel: remote ? '返回表格' : '取消', onCancel: close,
    context: native ? { label: '引用系列', items: ['订单量', '订单趋势'] } :
      { label: '数据表', items: [value.columns.length + ' 列', value.rows.length + ' 条记录'] },
    onApply(next) {
      if (native && (!Array.isArray(next) || JSON.stringify(next[0]) !== '["月份","订单"]' ||
        next.slice(1).some(row => !Array.isArray(row) || row.length !== 2 || typeof row[1] !== 'number'))) return '请保留原表头，每行填写月份和订单数。';
      if (!native) {
        if (!Array.isArray(next?.columns) || !Array.isArray(next.rows) || next.columns.some(c => !c?.field || !c.title || !['text','number','boolean'].includes(c.type))) return '请填写 columns 和 rows，并为每列声明名称、标识和类型。';
        for (const [index, row] of next.rows.entries()) {
          if (!row || typeof row !== 'object' || Array.isArray(row)) return '第 ' + (index + 1) + ' 行应为记录对象。';
          for (const c of next.columns) if (row?.[c.field] != null && typeof row[c.field] !== (c.type === 'text' ? 'string' : c.type)) return '第 ' + (index + 1) + ' 行「' + c.title + '」类型应为 ' + c.type;
        }
      }
      values[scene] = next;
      close();
    }
  };
  if (native) { dialog.showModal(); byId('modal').append(editor); }
  else { byId('preview').hidden = true; byId('inline').append(editor); }
}
function choose(button) {
  scene = button.dataset.scene;
  for (const item of document.querySelectorAll('[data-scene]')) item.setAttribute('aria-pressed', String(item === button));
  byId('inline').replaceChildren();
  preview();
}
for (const button of document.querySelectorAll('[data-scene]')) button.onclick = () => choose(button);
byId('open').onclick = open;
byId('close').onclick = close;
dialog.oncancel = event => { event.preventDefault(); close(); };
byId('save').onclick = () => { saved = JSON.stringify(values.chart); preview(); byId('state').textContent = '已保存到本次示例'; };
new ResizeObserver(() => chart?.resize()).observe(byId('plot'));
choose(document.querySelector('[data-scene=chart]'));
