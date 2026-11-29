import { categoricalPresets, continuousPresets, readColor, withAlpha } from '../dist/index.js';
import { categoryColor, names, paint, layerPaint, barPreview, nativeGradient, heatValues } from './previews.js';

const tabs = {
  color: '单色输入',
  items: '按项配色',
  palette: '分类调色板',
  'palette-picker': '调色板选择',
  fill: '填充方式',
  opacity: '透明度',
  stops: '渐变色标',
  ramp: '色带编辑',
  'ramp-picker': '色带选择',
  scale: '连续色阶',
  bands: '分档色阶',
  layers: '填充图层'
};
const kinds = [
  { id: 'linear', label: '线性渐变' },
  { id: 'radial', label: '径向高光' },
  { id: 'image', label: '纹理图片' }
];
const textures = [
  {id:'linen', label:'斜纹底图', path:'linen.svg', src:'/examples/linen.svg'},
  {id:'dots', label:'点阵底图', path:'dots.svg', src:'/examples/dots.svg'}
];
const layer = (id, kind) =>
  kind === 'image'
    ? {
        id,
        kind,
        visible: true,
        label: '斜纹底图',
        texture: 'linen',
        size: 'auto',
        position: 'center',
        repeat: 'no-repeat'
      }
    : {
        id,
        kind,
        visible: true,
        label: kinds.find((k) => k.id === kind).label,
        color: kind === 'linear' ? '#387b78' : '#d8f3d5',
        opacity: kind === 'linear' ? 100 : 75,
        angle: 130
      };
const palettes = [
  ['original', '青橙', ['#257d94','#54b9a8','#c2df91','#f4b65e','#dc563b']],
  ['ocean', '海洋蓝', ['#a4dada','#6ac4c7','#309bb6','#2972a2','#334c89']],
  ['ember', '暖焰', ['#9275a6','#bd7090','#dc6e64','#f4a354','#f8d478']],
  ['evening', '晚高峰', ['#c2d8dd','#ac80b1','#88456f']]
].map(([id, label, colors]) => ({id, label, stops:colors.map((color, i) => ({color, offset:i / (colors.length - 1)}))}));
const initial = {
  palettes,
  paletteName:categoricalPresets[0].label,
  paletteColors:[...categoricalPresets[0].colors],
  chosenPalette:structuredClone(categoricalPresets[0]),
  chosenRamp:structuredClone(palettes[0]),
  tab: 'color',
  single: 'sector',
  items: 'sector',
  series: 'line',
  fillHost: 'css',
  alphaHost: 'css',
  focus: names[0],
  overrides: {},
  line: '#ffb34a',
  bar: null,
  css: 'var(--traffic-accent)',
  base: '#e2efe6',
  cssMode: 'gradient',
  areaMode: 'gradient',
  areaColor: '#35877e',
  areaOpacity: 58,
  geometry: 'linear',
  angle: 125,
  cx: 35,
  cy: 30,
  rx: 82,
  ry: 95,
  stops: [
    { offset: 0, color: '#daeee0' },
    { offset: 0.49, color: '#56ab95' },
    { offset: 1, color: '#165662' }
  ],
  rampName:'晚高峰',
  rampStops: [
    {offset:0, color:'#c2d8dd'},
    {offset:0.5, color:'#ac80b1'},
    {offset:1, color:'#88456f'}
  ],
  scope: 'scaleComponent',
  bands: { min:0, max:120, show:true, split:60, colors:['#edf6f1','#286f62'] },
  scaleComponent: { min: 0, max: 120, show: true, colors: continuousPresets[0].colors },
  scaleNative: { min: 0, max: 120, show: true, colors: ['#192c52', '#267b9a', '#70dfbc', '#fde987'] },
  layers: [layer('a', 'radial'), { ...layer('b', 'image'), size: '48px 48px', repeat: 'repeat' }, layer('c', 'linear')],
  selectedLayer: 'a'
};
const storage = 'glacier:config-panel-controls:examples:1';
function loadState() {
  const base = structuredClone(initial);
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (saved && typeof saved === 'object') {
      delete saved.colors;
      Object.assign(base, saved);
    }
  } catch {}
  if (!Array.isArray(base.palettes)) base.palettes = structuredClone(initial.palettes);
  if (!Array.isArray(base.paletteColors) || !base.paletteColors.length) base.paletteColors = structuredClone(initial.paletteColors);
  if (!Array.isArray(base.chosenPalette?.colors) || !base.chosenPalette.colors.length) base.chosenPalette = structuredClone(initial.chosenPalette);
  if (!Array.isArray(base.chosenRamp?.stops) || base.chosenRamp.stops.length < 2) base.chosenRamp = structuredClone(initial.chosenRamp);
  if (!Array.isArray(base.stops) || !base.stops.length) base.stops = structuredClone(initial.stops);
  if (!Array.isArray(base.rampStops) || base.rampStops.length < 2) base.rampStops = structuredClone(initial.rampStops);
  if (!Array.isArray(base.layers)) base.layers = structuredClone(initial.layers);
  return base;
}
const state = loadState();
const linkedTab = () => location.hash.slice(1);
if (Object.hasOwn(tabs, linkedTab())) state.tab = linkedTab();
if (!Object.hasOwn(tabs, state.tab)) state.tab = 'color';
let fromFill = false;
const fields = document.querySelector('#fields'),
  nodes = new Map();
let display = [];
function target(s) {
  if (s.tab === 'color') return s.single;
  if (s.tab === 'items') return s.items === 'sector' ? 'sector' : s.series;
  if (s.tab === 'fill') return s.fillHost === 'area' ? 'area' : s.cssMode === 'gradient' ? 'fill' : 'css';
  if (s.tab === 'stops') return 'fill';
  if (s.tab === 'opacity') return s.alphaHost;
  return s.tab;
}
function preview(patch = {}) {
  const sample = { ...state, ...patch };
  paint(sample, target(sample));
}
function update(patch) {
  Object.assign(state, patch);
  try {
    localStorage.setItem(storage, JSON.stringify(state));
  } catch {}
  render();
}
function navigate(tab, from = false) {
  fromFill = from;
  history.replaceState(null, '', '#' + tab);
  update({ tab });
}
window.addEventListener('hashchange', () => {
  if (Object.hasOwn(tabs, linkedTab())) navigate(linkedTab());
});
const nav = document.querySelector('#navigation');
const navSelect = document.createElement('select');
navSelect.setAttribute('aria-label', '配置控件');
nav.after(navSelect);
for (const [id, label] of Object.entries(tabs)) {
  const b = document.createElement('button');
  b.textContent = label;
  b.dataset.tab = id;
  b.onclick = () => navigate(id);
  nav.append(b);
  navSelect.add(new Option(label, id));
}
navSelect.onchange = () => navigate(navSelect.value);
function control(tag, key, config) {
  const id = state.tab + '/' + key;
  let node = nodes.get(id);
  if (!node || node.localName !== tag) {
    node = document.createElement(tag);
    nodes.set(id, node);
  }
  node.config = config;
  display.push(node);
}
function select(key, label, options, change = (v) => update({ [key]: v }), value = state[key]) {
  const row = document.createElement('label'),
    el = document.createElement('select');
  row.className = 'host-field';
  row.append(label, el);
  for (const [v, text] of options) el.add(new Option(text, v));
  el.value = value;
  el.onchange = () => change(el.value);
  display.push(row);
}
function number(key, label, min, max) {
  const row = document.createElement('label'),
    el = document.createElement('input');
  row.className = 'host-field';
  row.append(label, el);
  Object.assign(el, { type: 'number', min, max, value: state[key], required: true });
  el.onchange = () => {
    if (el.reportValidity()) update({ [key]: el.valueAsNumber });
  };
  display.push(row);
}
function action(label, fn) {
  const b = document.createElement('button');
  b.className = 'action';
  b.textContent = label;
  b.onclick = fn;
  display.push(b);
}
function field(key, label, format = 'hex', extra = {}) {
  control('gpc-color', key, {
    label,
    value: state[key],
    format,
    onChange: (v) => update({ [key]: v }),
    onPreview: (v) => preview({ [key]: v }),
    onReset: state[key] !== initial[key] ? () => update({ [key]: initial[key] }) : undefined,
    ...extra
  });
}
function categories(id, value) {
  const overrides = { ...state.overrides };
  if (value === undefined) delete overrides[id];
  else overrides[id] = value;
  return overrides;
}
function single() {
  select('single', '应用位置', [
    ['sector', '分类占比 · ' + state.focus],
    ['css', 'HTML/CSS · 卡片背景'],
    ['line', 'ECharts · 转化率折线'],
    ['bar', 'ECharts · 原图渐变柱面']
  ]);
  if (state.single === 'sector') {
    const id = state.focus;
    control('gpc-color', 'cat:' + id, {
      label: id,
      value: categoryColor(id, state.overrides),
      swatches: names.map(name => categoryColor(name, state.overrides)),
      onRestore: !Object.hasOwn(state.overrides, id) ? () => update({ overrides: categories(id) }) : undefined,
      onChange: (v) => update({ overrides: categories(id, v) }),
      onPreview: (v) => preview({ overrides: categories(id, v) }),
      onReset: Object.hasOwn(state.overrides, id) ? () => update({ overrides: categories(id) }) : undefined
    });
  } else if (state.single === 'css') {
    field('css', '卡片背景', 'css');
    cssOpacity();
  } else nativeColor(state.single);
}
function nativeColor(key) {
  field(key, key === 'line' ? '转化率线条' : '样本量柱面', 'hex', {
    previewFill: key === 'bar' && !state.bar ? barPreview : undefined,
    initialColor: key === 'bar' ? nativeGradient.colorStops[0].color : undefined
  });
}
function items() {
  select('items', '应用位置', [
    ['sector', '按分类 · 杭州出行方式'],
    ['series', '按系列 · 原图柱线双轴']
  ]);
  if (state.items === 'sector')
    control('gpc-item-colors', 'categories', {
      items: names.map((id) => ({
        id,
        label: id,
        color: categoryColor(id, state.overrides),
        overridden: Object.hasOwn(state.overrides, id)
      })),
      selectedId: state.focus,
      onSelect: (id) => update({ focus: id }),
      onPreview: (id, v) => preview({ focus: id, overrides: categories(id, v) }),
      onChange: (id, v) => update({ overrides: categories(id, v) }),
      onReset: (id) => update({ overrides: categories(id) })
    });
  else {
    select('series', '图表系列', [
      ['line', '转化率 · 折线'],
      ['bar', '样本量 · 柱形']
    ]);
    nativeColor(state.series);
  }
}
function cssOpacity() {
  const parsed = readColor(state.css, 'css', document.body);
  if (parsed)
    control('gpc-opacity', 'cssAlpha', {
      label: '颜色不透明度',
      value: parsed.alpha,
      onChange: (n) => update({ css: withAlpha(parsed, n) }),
      onPreview: (n) => preview({ css: withAlpha(parsed, n) })
    });
}
function areaOpacity() {
  control('gpc-opacity', 'areaAlpha', {
    label: '填充不透明度',
    value: state.areaOpacity,
    onChange: (n) => update({ areaOpacity: n }),
    onPreview: (n) => preview({ areaOpacity: n })
  });
}
function fill() {
  select('fillHost', '应用位置', [
    ['css', 'HTML/CSS · 卡片背景'],
    ['area', '统计图 · 面积填充']
  ]);
  const css = state.fillHost === 'css',
    key = css ? 'cssMode' : 'areaMode';
  control('gpc-fill-mode', key, {
    label: '填充方式',
    value: state[key],
    onChange: (v) => update({ [key]: v })
  });
  if (!css) {
    field('areaColor', '面积主色');
    areaOpacity();
    return;
  }
  if (state.cssMode === 'solid') {
    field('css', '填充颜色', 'css');
    return;
  }
  select('geometry', '渐变类型', [
    ['linear', '线性'],
    ['radial', '径向']
  ]);
  if (state.geometry === 'linear') number('angle', '方向（°）', 0, 360);
  else {
    number('cx', '圆心 X（%）', 0, 100);
    number('cy', '圆心 Y（%）', 0, 100);
    number('rx', '水平半径（%）', 1, 200);
    number('ry', '垂直半径（%）', 1, 200);
  }
  action('编辑色标', () => navigate('stops', true));
}
function layers() {
  const active = state.layers.find((l) => l.id === state.selectedLayer);
  const change = (key, v, previewing = false) => {
    const layers = state.layers.map((l) => (l === active ? { ...l, [key]: v } : l));
    if (previewing) preview({ layers });
    else update({ layers });
  };
  control('gpc-fill-layers', 'list', {
    label: '图层 · 从上到下',
    value: state.layers.map((l) => ({ ...l, preview: layerPaint(l) })),
    selectedId: active?.id,
    kinds,
    onSelect: (id) => update({ selectedLayer: id }),
    onAdd: (kind) => {
      const id = 'layer-' + Date.now().toString(36);
      update({ layers: [layer(id, kind), ...state.layers], selectedLayer: id });
    },
    onChange: (rows) => {
      const layers = rows.map(({ preview, ...l }) => l);
      update({
        layers,
        selectedLayer: layers.some((l) => l.id === active?.id) ? active.id : layers[0]?.id
      });
    }
  });
  if (active?.kind === 'image') {
    control('gpc-image-picker', 'texture', {
      label: '纹理图片', scope: active.id, items: textures,
      value: textures.find(item => item.id === active.texture),
      onChange: item => update({
        layers: state.layers.map(l => l === active ? {...l, texture:item.id, label:item.label} : l)
      })
    });
    control('gpc-background-image-settings', 'geometry', {
      scope: active.id, value: {size:active.size, position:active.position, repeat:active.repeat},
      onPreview: (value, field) => change(field, value[field], true),
      onChange: (value, field) => change(field, value[field])
    });
  } else if (active) {
    control('gpc-color', 'layerColor:' + active.id, {
      label: '图层颜色',
      value: active.color,
      onChange: (v) => change('color', v),
      onPreview: (v) => change('color', v, true)
    });
    control('gpc-opacity', 'layerOpacity:' + active.id, {
      label: '图层不透明度',
      value: active.opacity,
      onChange: (v) => change('opacity', v),
      onPreview: (v) => change('opacity', v, true)
    });
    if (active.kind === 'linear') {
      const row = document.createElement('label'),
        angle = document.createElement('input');
      row.className = 'host-field';
      row.append('图层方向（°）', angle);
      Object.assign(angle, { type: 'number', step: 'any', value: active.angle, required: true });
      angle.onchange = () => {
        if (angle.reportValidity()) change('angle', angle.valueAsNumber);
      };
      display.push(row);
    }
  }
  field('base', '底色', 'css');
}
const builders = {
  color: single,
  items,
  palette() {
    control('gpc-color-palette-editor', 'palette', {
      name:state.paletteName, value:state.paletteColors,
      onPreview:paletteColors => preview(paletteColors ? {paletteColors} : {}),
      onChange:(paletteColors,paletteName) => update({paletteColors,paletteName})
    });
  },
  'palette-picker'() {
    control('gpc-color-palette-picker', 'library', {
      palettes:state.categoryLibrary, value:state.chosenPalette,
      onPreviewColors:colors => preview(colors ? {chosenPalette:{label:'自定义',colors}} : {}),
      onColorsChange:colors => update({chosenPalette:{id:'current',label:'自定义',colors}}),
      onPalettesChange:categoryLibrary => update({categoryLibrary}),
      onChange:chosenPalette => update({chosenPalette})
    });
  },
  fill,
  layers,
  opacity() {
    select('alphaHost', '作用对象', [
      ['css', 'HTML/CSS · 背景颜色'],
      ['area', '统计图 · 整个面积']
    ]);
    if (state.alphaHost === 'css') {
      field('css', '背景色', 'css');
      cssOpacity();
    } else {
      field('areaColor', '面积主色');
      areaOpacity();
    }
  },
  stops() {
    if (fromFill) action('返回填充方式', () => navigate('fill'));
    control('gpc-gradient-stops', 'stops', {
      label: '渐变色标',
      value: state.stops,
      onChange: (stops) => update({ stops }),
      onPreview: (stops) => preview({ stops })
    });
  },
  ramp() {
    control('gpc-color-ramp-editor', 'ramp', {
      name:state.rampName, value:state.rampStops,
      onPreview:rampStops => preview(rampStops ? {rampStops} : {}),
      onChange:(rampStops,rampName) => update({rampStops,rampName})
    });
  },
  'ramp-picker'() {
    control('gpc-color-ramp-picker', 'library', {
      palettes:state.palettes, value:state.chosenRamp,
      onPalettesChange:palettes => update({palettes}),
      onChange:chosenRamp => update({chosenRamp})
    });
  },
  scale() {
    select('scope', '应用位置', [
      ['scaleComponent', '公共外观 · 热力图'],
      ['scaleNative', 'ECharts 原图 · 热力图']
    ]);
    control('gpc-color-scale', state.scope, {
      value: state[state.scope],
      presets: state.scope === 'scaleComponent' ? continuousPresets : undefined,
      onChange: (v) => update({ [state.scope]: v })
    });
  },
  bands() {
    const scale = state.bands;
    control('gpc-scale-ramp','band-palette',{label:'指标色带',mode:'bands',value:scale.colors,
      presets:continuousPresets.map(p => ({...p, colors:[p.colors[0], p.colors.at(-1)]})),
      onChange:colors => update({bands:{...scale,colors}})});
    control('gpc-number','split',{label:'两档分界',value:scale.split,
      validate:n => Number.isFinite(n) ? '' : '请输入分界值。',
      onChange:split => update({bands:{...scale,split}})});
    const low = heatValues.filter(value => value <= scale.split).length;
    control('gpc-scale-bands','details',{label:'分档明细', countLabel:'格数',
      rows:scale.colors.map((color,i) => {
        const recolor = value => ({...scale,colors:scale.colors.map((old,j) => i === j ? value : old)});
        return {range:(i ? '> ' : '≤ ') + scale.split, count:i ? heatValues.length-low : low,
          color:{value:color, onChange:value => update({bands:recolor(value)}),
            onPreview:value => preview({bands:recolor(value)})}};
      })});
  }
};
function render() {
  document.querySelector('#heading').textContent = tabs[state.tab];
  navSelect.value = state.tab;
  for (const b of nav.children) {
    if (b.dataset.tab === state.tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  display = [];
  builders[state.tab]();
  const keep = new Set(display);
  for (const el of [...fields.children]) if (!keep.has(el)) el.remove();
  for (const [key, el] of nodes) if (!keep.has(el)) nodes.delete(key);
  display.forEach((el, i) => {
    if (fields.children[i] !== el) fields.insertBefore(el, fields.children[i] || null);
  });
  preview();
}
render();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => preview());

const themeBtns = [...document.querySelectorAll('[data-theme-opt]')];
for (const btn of themeBtns) {
  btn.addEventListener('click', () => {
    document.documentElement.dataset.theme = btn.dataset.themeOpt;
    for (const b of themeBtns) b.setAttribute('aria-pressed', String(b === btn));
    requestAnimationFrame(() => preview());
  });
}
document.querySelector('#reset-demo')?.addEventListener('click', () => {
  try {
    localStorage.removeItem(storage);
  } catch {}
  const activeTab = state.tab;
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, structuredClone(initial), { tab: activeTab });
  nodes.clear();
  render();
});
