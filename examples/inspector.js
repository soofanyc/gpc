import '../dist/inspector.js';

const $ = (id) => document.getElementById(id);
const groups = {
  字段编辑: { field: '字段名与单位', feedback: '行内提示', reset: '单项还原' },
  对象与操作: { tag: '类型与来源标签', locate: '查看与定位', count: '计数标记', remove: '单项移除' },
  数据筛选: { chip: '可移除条件标签' }
};
const hosts = {
  ring: {
    title: '扇区设置',
    object: '出行方式结构',
    source: '画法默认',
    override: '实例覆盖',
    fields: [
      ['内半径', 40, '%'],
      ['外半径', 74, '%']
    ],
    edited: 39,
    invalid: 74
  },
  line: {
    title: '线条样式',
    object: '转化率 · 折线',
    source: '原图',
    override: '本图覆盖',
    fields: [['线宽', 2, 'px']],
    edited: 7,
    invalid: -1
  },
  css: {
    title: '卡片尺寸',
    object: 'width',
    source: '同类规则',
    override: '行内覆盖',
    fields: [['宽度', '436px', '']],
    edited: '60%',
    invalid: 'wide'
  }
};
const columns = { apple: '苹果销量', pear: '梨销量' };
const sourceRows = [
  [42, 18],
  [0, null],
  [59, 26],
  [64, 31],
  [70, 29],
  [58, 36],
  [62, 40],
  [54, 33],
  [48, 30],
  [75, 42],
  [68, 35],
  [81, 46]
];
const original = [
  { id: 'product', name: '主推产品', type: '柱形', column: 'apple' },
  { id: 'comparison', name: '对照产品', type: '折线', column: 'pear' }
];
const series = [...original],
  removed = [],
  examples = new Map();
const filters = new Map([
  ['apple', { op: 'min', value: 50 }],
  ['pear', { op: 'max', value: 90 }]
]);
let atom = 'field',
  mapping;
const demo = $('demo');

function element(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function control(tag, config) {
  const el = element('gpc-' + tag);
  el.config = config;
  return el;
}
function button(text, click) {
  const b = element('button', '', text);
  b.type = 'button';
  b.onclick = click;
  return b;
}
function heading(title, source) {
  $('heading').textContent = title;
  $('object').config = { label: source };
}
function announce(text) {
  $('announcement').textContent = text;
}
for (const [name, items] of Object.entries(groups)) {
  $('menu').append(element('h2', '', name));
  const group = element('optgroup');
  group.label = name;
  for (const [id, label] of Object.entries(items)) {
    const b = button(label, () => choose(id));
    b.dataset.atom = id;
    $('menu').append(b);
    group.append(new Option(label, id));
  }
  $('compact-menu').append(group);
}
function choose(id) {
  atom = id;
  mapping = undefined;
  $('compact-menu').value = id;
  for (const b of $('menu').querySelectorAll('button'))
    b.setAttribute('aria-current', b.dataset.atom === id ? 'page' : 'false');
  const field = Object.hasOwn(groups.字段编辑, id);
  $('host').hidden = $('host').labels[0].hidden = !field;
  $('fixed-host').hidden = field;
  $('fixed-host').textContent = id === 'chip' ? '表格编辑器 · 月度销量' : '组件面板 · 月度销量对比';
  $('feedback-mode').hidden = id !== 'feedback';
  if (field) fieldExample();
  else if (id === 'chip') filterExample();
  else seriesExample();
}
$('compact-menu').onchange = (e) => choose(e.target.value);
$('host').onchange = $('mode').onchange = () => fieldExample();

function fieldExample() {
  const host = $('host').value,
    data = hosts[host],
    key = atom + '-' + host;
  if (!examples.has(key))
    examples.set(key, { values: atom === 'reset' ? { 0: data.edited } : {}, showError: atom === 'feedback' });
  const sample = examples.get(key);
  const value = (i) => sample.values[i] ?? data.fields[i][1];
  heading(data.title, data.object);
  demo.replaceChildren();
  if (atom === 'feedback' && $('mode').value === 'readonly') {
    const field = control('field-label', {
      label: host === 'ring' ? '数值字段' : host === 'css' ? '宽度' : '对象路径'
    });
    const input = element('input');
    input.slot = 'control';
    input.disabled = true;
    input.value = host === 'ring' ? '待绑定' : host === 'css' ? '436px' : 'grid[0]';
    field.append(input);
    const region = element('div', 'block');
    const reason = {
      ring: '请先选择取数表，再绑定数值字段。',
      line: '此对象可以查看，现有字段由页面控制。',
      css: '此元素由页面脚本管理，无法单独写入宽度。'
    };
    const hint = control('feedback', { kind: 'readonly', text: reason[host] });
    hint.id = 'readonly-reason';
    input.setAttribute('aria-describedby', hint.id);
    heading(
      host === 'ring' ? '字段映射' : host === 'line' ? '配置对象' : data.title,
      host === 'line' ? '网格' : data.object
    );
    region.append(field, hint);
    demo.append(region);
    return;
  }
  const preview = element('div', 'preview');
  function draw() {
    if (host === 'ring') {
      preview.innerHTML =
        '<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="生效半径"><circle cx="50" cy="50" r="48" fill="none" stroke="var(--line)" stroke-dasharray="2 3"/><circle class="band" cx="50" cy="50" fill="none" stroke="var(--accent)"/></svg><div><small class="muted">生效半径</small><p>内缘 <b id="effective-inner"></b></p><p>外缘 <b id="effective-outer"></b></p></div>';
      const band = preview.querySelector('.band');
      band.setAttribute('r', (value(0) + value(1)) * 0.24);
      band.setAttribute('stroke-width', (value(1) - value(0)) * 0.48);
      preview.querySelector('#effective-inner').textContent = value(0) + '%';
      preview.querySelector('#effective-outer').textContent = value(1) + '%';
    } else if (host === 'line') {
      preview.innerHTML =
        '<svg class="stroke" viewBox="0 0 130 50" role="img" aria-label="转化率线宽预览"><path d="M4 38 28 29 48 35 76 14 96 23 125 6" fill="none" stroke="var(--accent)"/></svg>';
      preview.querySelector('path').setAttribute('stroke-width', value(0));
      preview.append(element('span', '', '生效线宽 ' + value(0) + ' px'));
    } else
      preview.replaceChildren(
        element(
          'code',
          '',
          (Object.hasOwn(sample.values, 0) ? 'element.style' : '.chart-card') +
            ' { width: ' +
            value(0) +
            '; }'
        )
      );
  }
  data.fields.forEach(([name, base, unit], i) => {
    const region = element('div', 'block'),
      input = element('input'),
      field = control('field-label', {});
    const reset = control('reset', {}),
      feedback = control('feedback', {});
    feedback.id = 'field-feedback-' + i;
    input.setAttribute('aria-describedby', feedback.id);
    input.slot = 'control';
    input.type = host === 'css' ? 'text' : 'number';
    input.step = 'any';
    reset.slot = 'action';
    function validate(v) {
      if (host === 'css')
        return CSS.supports('width', v) ? '' : '请输入有效的 CSS 宽度，如 436px、60% 或 auto。';
      if (!Number.isFinite(v) || v < 0) return '请输入大于或等于 0 的有效数值。';
      if (host === 'ring' && (i === 0 ? v >= value(1) : v <= value(0))) return '内半径必须小于外半径。';
      if (host === 'ring' && v > 100) return '半径不能超过 100%。';
      return '';
    }
    function message(text) {
      feedback.config = { kind: 'error', text };
      input.setAttribute('aria-invalid', String(Boolean(text)));
    }
    function show() {
      input.value = value(i);
      const changed = Object.hasOwn(sample.values, i);
      field.config = { label: name, unit, source: changed ? data.override : data.source };
      reset.config = { label: name, onReset: changed ? () => commit(true) : undefined };
    }
    function commit(clear = false) {
      if (!input.isConnected) return;
      clear = clear || (!input.value && !input.validity.badInput);
      const next = clear ? base : host === 'css' ? input.value : input.valueAsNumber;
      const error = validate(next);
      message(error);
      if (error) return;
      sample.showError = false;
      if (clear) delete sample.values[i];
      else if (next !== value(i)) sample.values[i] = next;
      show();
      draw();
    }
    input.oninput = () => message('');
    input.onblur = () => commit();
    input.onkeydown = (e) => {
      if (e.key === 'Enter') input.blur();
    };
    field.append(input, reset);
    region.append(field, feedback);
    demo.append(region);
    show();
    if (sample.showError && i === 0) {
      input.value = data.invalid;
      message(validate(data.invalid));
    }
  });
  demo.append(preview);
  draw();
}

function seriesExample() {
  demo.replaceChildren();
  if (mapping) {
    heading('字段映射', 'GDMP');
    const region = element('div', 'block'),
      field = control('field-label', { label: mapping.name + '取值列', source: '月度销量' });
    const select = element('select');
    select.slot = 'control';
    Object.entries(columns).forEach(([id, name]) => select.add(new Option(name, id)));
    select.value = mapping.column;
    select.onchange = () => {
      mapping.column = select.value;
      announce('已绑定' + columns[select.value]);
    };
    field.append(select);
    region.append(
      field,
      button('返回序列', () => {
        const id = mapping.id;
        mapping = undefined;
        seriesExample();
        demo.querySelector('[data-locate="' + id + '"]').focus();
      })
    );
    demo.append(region);
    field.updateComplete.then(() => {
      if (select.isConnected) select.focus();
    });
    return;
  }
  heading('序列', '月度销量');
  $('heading').append(control('count', { value: series.length, label: '本图序列数' }));
  for (const item of series) {
    const row = element('div', 'block series'),
      line = element('div', 'line'),
      identity = element('div', 'tools');
    identity.append(element('strong', '', item.name), control('tag', { label: item.type }));
    line.append(
      identity,
      control('remove', {
        label: '从本图移出「' + item.name + '」',
        onRemove: () => {
          const index = series.indexOf(item);
          removed.push({ item, index });
          series.splice(index, 1);
          seriesExample();
          $('undo-series').focus();
          announce('已移出' + item.name + '，原表仍有 12 行');
        }
      })
    );
    const source = element('div', 'source muted', '取值列');
    const locate = control('locate', {
      label: columns[item.column],
      ariaLabel: '查看' + item.name + '的取值列映射',
      onLocate: () => {
        mapping = item;
        seriesExample();
      }
    });
    locate.dataset.locate = item.id;
    source.append(locate);
    row.append(line, source);
    demo.append(row);
  }
  if (!series.length) demo.append(element('div', 'block muted', '本图没有序列。'));
  const foot = element('div', 'foot');
  foot.append(control('tag', { label: 'GDMP' }), '原表 12 行');
  demo.append(foot);
  if (removed.length) {
    const undo = button('撤销移出', () => {
      const { item, index } = removed.pop();
      series.splice(index, 0, item);
      seriesExample();
      announce('已恢复' + item.name);
    });
    undo.id = 'undo-series';
    foot.append(undo);
  }
}

function filterExample() {
  heading('筛选条件', '月度销量');
  $('heading').append(control('count', { value: filters.size, label: '生效条件数' }));
  demo.replaceChildren();
  const chips = element('div', 'block tools');
  for (const [field, r] of filters)
    chips.append(
      control('filter-chip', {
        label: columns[field] + (r.op === 'min' ? ' ≥ ' : ' ≤ ') + r.value,
        ariaLabel: '移除' + columns[field] + '筛选',
        onRemove: () => {
          filters.delete(field);
          filterExample();
          $('edit-filter').focus();
          announce($('filtered-count').textContent);
        }
      })
    );
  if (!filters.size) chips.textContent = '未设置筛选条件';
  const tools = element('div', 'block tools');
  tools.hidden = true;
  const edit = button('设置条件', () => {
    tools.hidden = !tools.hidden;
    edit.setAttribute('aria-expanded', String(!tools.hidden));
    if (!tools.hidden) column.focus();
  });
  edit.id = 'edit-filter';
  edit.setAttribute('aria-expanded', 'false');
  chips.append(edit);
  function select(label, options) {
    const row = element('label', '', label),
      field = element('select');
    Object.entries(options).forEach(([k, v]) => field.add(new Option(v, k)));
    row.append(field);
    tools.append(row);
    return field;
  }
  const column = select('字段', columns),
    op = select('条件', { min: '≥ 下限', max: '≤ 上限' }),
    label = element('label', '', '数值'),
    input = element('input');
  input.type = 'number';
  input.required = true;
  input.step = 'any';
  label.append(input);
  function selectRule() {
    const r = filters.get(column.value);
    op.value = r?.op ?? (column.value === 'apple' ? 'min' : 'max');
    input.value = r?.value ?? (column.value === 'apple' ? 50 : 90);
  }
  column.value = Object.keys(columns).find((k) => !filters.has(k)) ?? 'apple';
  column.onchange = selectRule;
  selectRule();
  const apply = button('应用', () => {
    if (input.reportValidity()) {
      filters.set(column.value, { op: op.value, value: input.valueAsNumber });
      filterExample();
      $('edit-filter').focus();
      announce($('filtered-count').textContent);
    }
  });
  input.onkeydown = (e) => {
    if (e.key === 'Enter') apply.click();
  };
  tools.append(label, apply);
  const table = element('table', 'data');
  table.innerHTML = '<thead><tr><th>月份</th><th>苹果销量</th><th>梨销量</th></tr></thead><tbody></tbody>';
  let count = 0;
  sourceRows.forEach(([apple, pear], i) => {
    const values = { apple, pear };
    for (const [key, r] of filters)
      if (values[key] === null || (r.op === 'min' ? values[key] < r.value : values[key] > r.value)) return;
    const tr = table.tBodies[0].insertRow();
    [i + 1 + '月', apple, pear ?? '—'].forEach((v) => (tr.insertCell().textContent = v));
    count++;
  });
  const output = element('output', 'foot', '显示 ' + count + ' / ' + sourceRows.length + ' 行');
  output.id = 'filtered-count';
  demo.append(chips, tools, output, table);
}
choose('field');
