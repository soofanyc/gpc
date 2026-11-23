import '../dist/index.js';
import { cases } from './composite-cases.js';
import { mountPreview } from './composite-preview.js';

const $ = (id) => document.getElementById('cf-' + id);
const storage = 'glacier:config-panel-controls:composite:v1';
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storage));
} catch {}
const groups = { range: 'ring', mixed: 'width', position: 'center' };
let group = Object.hasOwn(groups, saved?.group) ? saved.group : 'range';
const chosen = Object.fromEntries(
  Object.entries(groups).map(([g, id]) => [g, cases[saved?.chosen?.[g]]?.group === g ? saved.chosen[g] : id])
);
const edits = saved?.edits || {};
const caseId = () => chosen[group],
  def = () => cases[caseId()];
const caseValue = (id, key) => edits[id]?.[key] ?? cases[id].defaults[cases[id].keys.indexOf(key)];
const value = (key) => caseValue(caseId(), key);
const draw = mountPreview({ $, def, caseId, value, caseValue });
const cssParse = (property, raw) => {
  if (!CSS.supports(property, raw) || /^(inherit|unset|revert|initial)$/.test(raw))
    throw Error('请输入有效的 CSS 长度、百分比或关键字。');
  return raw;
};
function store() {
  try {
    localStorage.setItem(storage, JSON.stringify({ group, chosen, edits }));
  } catch {}
}
function change(key, next) {
  const override = (edits[caseId()] ??= {});
  if (next === undefined) delete override[key];
  else override[key] = next;
  store();
  update();
}
function update() {
  const d = def(),
    id = caseId(),
    fields = d.keys.map((key, i) => ({
      key,
      label: d.labels[i],
      value: value(key),
      defaultValue: d.defaults[i],
      resettable: Object.hasOwn(edits[id] || {}, key),
      unit: d.unit,
      min: d.bounds?.[i][0],
      max: d.bounds?.[i][1]
    }));
  let config, tag;
  if (group === 'mixed') {
    tag = 'gpc-typed-value';
    const [f] = fields;
    config = {
      ...f,
      showType: true,
      presets: d.picks,
      onChange: (v) => change(f.key, v),
      onReset: f.resettable ? () => change(f.key) : undefined
    };
    if (id === 'bar') {
      config.parse = (raw) => (raw.endsWith('%') ? raw : Number(raw));
      config.validate = (v) =>
        v === undefined ||
        (Number.isFinite(v) && v >= 0) ||
        (typeof v === 'string' && /^\d+(?:\.\d+)?%$/.test(v))
          ? ''
          : '柱宽可填非负数值或百分比。';
    } else if (id === 'smooth') {
      Object.assign(config, {
        format: 'boolean-number',
        number: { label: '系数', min: 0, max: 1, increment: 0.05, defaultValue: 0.35 }
      });
    } else config.parse = (raw) => cssParse('width', raw);
  } else {
    tag = group === 'range' ? 'gpc-range' : 'gpc-position';
    if (id === 'constraint')
      fields.forEach((f, i) =>
        Object.assign(f, { kind: 'typed', parse: (raw) => cssParse(i ? 'max-width' : 'min-width', raw) })
      );
    if (id === 'align')
      fields.forEach((f, i) =>
        Object.assign(f, {
          kind: 'segments',
          options: i ? { top: '上', middle: '中', bottom: '下' } : { left: '左', center: '中', right: '右' }
        })
      );
    config = { label: d.title, fields, onChange: change, onReset: (key) => change(key) };
    if (group === 'range' && d.bounds)
      config.validatePair = (lo, hi) => (lo < hi ? '' : d.labels[0] + '须小于' + d.labels[1] + '。');
  }
  const container = $('fields');
  if (container.firstElementChild?.dataset.example !== id) {
    const el = document.createElement(tag);
    el.dataset.example = id;
    container.replaceChildren(el);
  }
  container.firstElementChild.config = config;
  $('host').textContent = d.host;
  $('subject').textContent = d.subject;
  $('object').textContent = d.object;
  $('fields-title').textContent = d.title;
  $('note').textContent = d.note;
  document.querySelector('#effective').textContent = JSON.stringify(
    Object.fromEntries(d.keys.map((k) => [k, value(k)])),
    null,
    2
  );
  document.querySelector('#overrides').textContent = JSON.stringify(edits[id] || {}, null, 2);
  draw();
}
function select() {
  for (const b of document.querySelectorAll('[data-group]'))
    b.setAttribute('aria-pressed', String(b.dataset.group === group));
  $('example').replaceChildren(
    ...Object.entries(cases)
      .filter(([, d]) => d.group === group)
      .map(([id, d]) => new Option(d.name, id))
  );
  $('example').value = caseId();
  update();
}
for (const b of document.querySelectorAll('[data-group]'))
  b.onclick = () => {
    group = b.dataset.group;
    select();
    store();
  };
$('example').onchange = (e) => {
  chosen[group] = e.target.value;
  select();
  store();
};
select();
