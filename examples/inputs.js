import '../dist/index.js';

const $ = (id) => document.getElementById(id);
const align = { left: '左', center: '中', right: '右' };
const patterns = { solid: '实线', dashed: '虚线', dotted: '点线' };
const examples = {
  component: {
    title: '月度订单与转化率',
    font: '"PingFang SC", "Source Han Sans CN", "Microsoft YaHei", sans-serif',
    number: 2,
    position: 'center',
    subject: '柱线双轴'
  },
  native: { title: '订单与转化率', font: 'sans-serif', number: 2, position: 'horizontal', subject: '原生双轴图' },
  css: { title: '路网运行简报', font: 'Georgia, "Times New Roman", serif', number: 16, position: 'left', subject: 'HTML 卡片' }
};
const fields = {
  number: 'gpc-number',
  visible: 'gpc-switch',
  title: 'gpc-text',
  font: 'gpc-font-family',
  pattern: 'gpc-select',
  position: 'gpc-segments'
};
const controls = Object.fromEntries(
  Object.entries(fields).map(([key, tag]) => {
    const control = document.createElement(tag);
    $('fields').append(control);
    return [key, control];
  })
);
const storage = 'glacier:config-panel-controls:inputs:1';
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storage));
} catch {}
let host = Object.hasOwn(examples, saved?.host) ? saved.host : 'component';
const edits = { component: {}, native: {}, css: {}, ...saved?.edits };
const edges = ['top', 'right', 'bottom', 'left'];
const isCss = () => host === 'css';
const value = (key) =>
  edits[host][isCss() && key === 'number' ? 'top' : key] ??
  { visible: true, pattern: 'solid', ...examples[host] }[key];
function savedKeys(key) {
  if (isCss() && key === 'number') return value('visible') ? edges : ['top'];
  return [key];
}
function store() {
  try {
    localStorage.setItem(storage, JSON.stringify({ host, edits }));
  } catch {}
}
function change(key, next) {
  for (const target of savedKeys(key)) {
    if (next === undefined) delete edits[host][target];
    else edits[host][target] = next;
  }
  store();
  render();
}
function setField(key, label, extra = {}) {
  controls[key].config = {
    scope: host,
    label,
    showKind: true,
    value: value(key),
    onChange: (v) => change(key, v),
    onReset: savedKeys(key).some((k) => Object.hasOwn(edits[host], k))
      ? () => change(key, undefined)
      : undefined,
    ...extra
  };
}
const data = [
  [38, 3.2],
  [46, 4.5],
  [59, 5.8],
  [52, 4.9],
  [67, 7.4],
  [74, 8.1]
];
function svgElement(tag, attrs, caption) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
  if (caption != null) el.textContent = caption;
  return el;
}
function plot() {
  const svg = $('plot'),
    w = svg.clientWidth,
    h = svg.clientHeight;
  if (!w || isCss()) return;
  const left = 26,
    right = w - 30,
    top = 13,
    bottom = h - 24;
  const dx = (right - left) / data.length,
    x = (i) => left + dx * (i + 0.5),
    y = (p) => bottom - (bottom - top) * p;
  svg.setAttribute('viewBox', [0, 0, w, h].join(' '));
  const marks = [];
  for (const tick of [0, 0.5, 1]) {
    marks.push(
      svgElement('line', { x1: left, x2: right, y1: y(tick), y2: y(tick), stroke: 'var(--line)' }),
      svgElement('text', { x: left - 4, y: y(tick) + 4, 'text-anchor': 'end' }, 100 * tick),
      svgElement('text', { x: right + 4, y: y(tick) + 4 }, 10 * tick + '%')
    );
  }
  const bw = Math.min(23, dx * 0.45),
    width = value('number'),
    pattern = value('pattern');
  for (const [i, [orders]] of data.entries()) {
    marks.push(
      svgElement('rect', {
        x: x(i) - bw / 2,
        y: y(orders / 100),
        width: bw,
        height: bottom - y(orders / 100),
        rx: 2,
        fill: 'var(--bar)'
      }),
      svgElement('text', { x: x(i), y: h - 6, 'text-anchor': 'middle' }, i + 1 + '月')
    );
  }
  marks.push(
    svgElement('polyline', {
      id: 'rate-line',
      points: data.map(([, rate], i) => [x(i), y(rate / 10)].join(',')).join(' '),
      fill: 'none',
      stroke: 'var(--accent)',
      'stroke-width': width,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray':
        pattern === 'solid'
          ? 'none'
          : pattern === 'dashed'
            ? [3 * width, 2 * width].join(' ')
            : '0.1 ' + Math.max(3, 2.3 * width)
    })
  );
  for (const [i, [, rate]] of data.entries())
    marks.push(svgElement('circle', { cx: x(i), cy: y(rate / 10), r: 2.4, fill: 'var(--accent)' }));
  svg.replaceChildren(...marks);
}
function previewTitle(title) {
  const heading = isCss() ? $('card').querySelector('h3') : $('preview-title');
  heading.textContent = title;
  heading.hidden = title === '';
}
function previewFont(family) {
  (isCss() ? $('card') : $('chart')).style.fontFamily = family || '';
}
function render() {
  const css = isCss(),
    native = host === 'native',
    visible = value('visible');
  const config = examples[host];
  for (const button of document.querySelectorAll('[data-host]'))
    button.setAttribute('aria-pressed', String(button.dataset.host === host));
  $('subject').textContent = config.subject;
  $('chart').hidden = css;
  $('card').hidden = !css;
  setField('number', css ? '上内边距' : '折线线宽', {
    unit: 'px',
    min: 0,
    increment: css ? 1 : 0.5,
    hint: css ? (visible ? '四边同步调整' : '仅调整上边') : undefined
  });
  setField('visible', css ? '四边联动' : '显示图例');
  setField('title', css ? '标题文字' : '图表标题', { onPreview: native ? undefined : previewTitle });
  setField('font', css ? '正文字体' : '默认字体', {
    onPreview: previewFont,
    onCancel: () => previewFont(value('font'))
  });
  setField('pattern', css ? '边框线型' : '折线线型', { options: patterns, lineSample: true });
  setField('position', css ? '文字对齐' : native ? '图例排列' : '图例位置', {
    options: native ? { horizontal: '横排', vertical: '竖排' } : align,
    disabled: !css && !visible,
    hint: !css && !visible ? '打开图例后可调整。' : ''
  });
  previewTitle(value('title'));
  previewFont(value('font'));
  if (css) {
    const padding = edges.map((key) => edits.css[key] ?? config.number);
    Object.assign($('card').style, {
      padding: padding.map((n) => n + 'px').join(' '),
      borderStyle: value('pattern'),
      textAlign: value('position')
    });
    $('caption').textContent = '内边距（上 / 右 / 下 / 左） ' + padding.join(' / ') + ' px';
  } else {
    const pos = value('position');
    $('legend').hidden = !visible;
    Object.assign($('legend').style, {
      flexDirection: pos === 'vertical' ? 'column' : 'row',
      justifyContent: { left: 'flex-start', center: 'center', right: 'flex-end' }[pos] ?? 'flex-start'
    });
    $('legend').querySelector('i').style.borderTopStyle = value('pattern');
    $('caption').textContent = '示例数据 · 订单数使用左轴，转化率使用右轴。';
    plot();
  }
  $('current').textContent = JSON.stringify(
    Object.fromEntries(Object.keys(fields).map((k) => [controls[k].config.label, value(k)])),
    null,
    2
  );
}
for (const button of document.querySelectorAll('[data-host]'))
  button.onclick = () => {
    host = button.dataset.host;
    store();
    render();
  };
new ResizeObserver(plot).observe($('plot'));
render();
