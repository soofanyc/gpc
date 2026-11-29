import {
  categoricalPresets,
  continuousPresets,
  fillPreview,
  readColor,
  withAlpha
} from '../dist/index.js';

const INITIAL_RAMPS = [
  {
    id: 'ocean',
    label: '海洋蓝',
    stops: [
      { offset: 0, color: '#a4dada' },
      { offset: 0.5, color: '#309bb6' },
      { offset: 1, color: '#295689' }
    ]
  },
  {
    id: 'ember',
    label: '暖焰',
    stops: [
      { offset: 0, color: '#f8d478' },
      { offset: 0.5, color: '#dc6e64' },
      { offset: 1, color: '#7a3b69' }
    ]
  },
  {
    id: 'evening',
    label: '晚高峰',
    stops: [
      { offset: 0, color: '#c2d8dd' },
      { offset: 0.5, color: '#ac80b1' },
      { offset: 1, color: '#88456f' }
    ]
  },
  {
    id: 'forest',
    label: '林深',
    stops: [
      { offset: 0, color: '#d7f2e3' },
      { offset: 0.5, color: '#4ca68a' },
      { offset: 1, color: '#144c44' }
    ]
  }
];

function initialState() {
  return {
    disabled: false,
    hexColor: '#126a59',
    cssColor: 'rgba(37, 99, 235, 0.72)',
    opacityStd: 72,
    opacityTrack: 58,
    opacityMixed: null,
    fillMode: 'gradient',
    itemSelected: 'south',
    items: [
      { id: 'east', label: '华东大区', color: '#2563eb', original: '#2563eb', overridden: false },
      { id: 'south', label: '华南大区', color: '#f97316', original: '#0ea5e9', overridden: true },
      { id: 'north', label: '华北大区', color: '#10b981', original: '#10b981', overridden: false, source: '系列样式' },
      { id: 'west', label: '西南大区', color: '#8b5cf6', original: '#8b5cf6', overridden: false },
      { id: 'mid', label: '华中大区', color: '#ec4899', original: '#ec4899', overridden: false },
      { id: 'ne', label: '东北大区', color: '#14b8a6', original: '#14b8a6', overridden: false },
      { id: 'nw', label: '西北大区', color: '#f59e0b', original: '#f59e0b', overridden: false },
      { id: 'hk', label: '港澳台地区', color: '#6366f1', original: '#6366f1', overridden: false }
    ],
    colorList: ['#126a59', '#3b82f6', '#f59e0b', '#126a59'],
    fillBase: {
      type: 'linear',
      x: 0,
      y: 0,
      x2: 1,
      y2: 1,
      colorStops: [
        { offset: 0, color: '#2dd4bf' },
        { offset: 1, color: '#2563eb' }
      ]
    },
    fillValue: {
      paint: {
        mode: 'gradient',
        solid: '#2563eb',
        gradient: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#2dd4bf' },
            { offset: 0.5, color: '#3b82f6' },
            { offset: 1, color: '#6366f1' }
          ]
        }
      },
      opacity: 90
    },
    geomType: 'linear',
    geomAngle: 135,
    geomRadial: { unit: '%', center: [35, 30], radii: [70] },
    gradStops: [
      { offset: 0, color: '#a7f3d0' },
      { offset: 0.52, color: '#0ea5e9' },
      { offset: 1, color: '#312e81' }
    ],
    layers: [
      { id: 'l1', label: '径向高光', visible: true, detail: '径向', preview: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,.7), transparent 65%)' },
      { id: 'l2', label: '主渐变层', visible: true, detail: '线性', preview: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
      { id: 'l3', label: '底部纯色', visible: true, detail: '纯色', preview: '#0f172a' }
    ],
    layerSelected: 'l1',
    paletteLibrary: structuredClone(categoricalPresets),
    paletteChosen: structuredClone(categoricalPresets[0]),
    paletteEditName: '业务主配色',
    paletteEditColors: ['#126a59', '#2563eb', '#f59e0b', '#e11d48', '#8b5cf6'],
    rampLibrary: structuredClone(INITIAL_RAMPS),
    rampChosen: structuredClone(INITIAL_RAMPS[0]),
    rampEditName: '晚高峰',
    rampEditStops: structuredClone(INITIAL_RAMPS[2].stops),
    scaleVal: { min: 0, max: 120, show: true, colors: [...continuousPresets[0].colors] },
    scaleRampColors: [...continuousPresets[1].colors],
    bandColors: ['#e0f2fe', '#7dd3fc', '#0284c7', '#1e3a8a'],
    stroke: { width: 2, line: 'dashed', color: '#2563eb', opacity: 75 }
  };
}

let state = initialState();
const cards = new Map();

function cssGradientFromStops(stops, angle = 90) {
  const parts = [...stops]
    .sort((a, b) => a.offset - b.offset)
    .map((s) => `${s.color} ${(s.offset * 100).toFixed(1)}%`);
  return `linear-gradient(${angle}deg, ${parts.join(', ')})`;
}

function geometryGradient(type, angle, radial) {
  if (type === 'linear') {
    return `linear-gradient(${angle}deg, #2dd4bf 0%, #3b82f6 55%, #6366f1 100%)`;
  }
  const [cx, cy] = radial.center;
  const r = radial.radii[0];
  return `radial-gradient(circle at ${cx}${radial.unit} ${cy}${radial.unit}, #fde68a 0%, #f97316 ${r}${radial.unit}, #7c2d12 100%)`;
}

function fillCssPreview(fillVal, base) {
  const paint = fillVal?.paint;
  const opacity = (fillVal?.opacity ?? 100) / 100;
  let bg = fillPreview(base);
  if (paint?.mode === 'solid') bg = paint.solid || '#2563eb';
  else if (paint?.gradient) bg = fillPreview(paint.gradient);
  return { bg, opacity };
}

function createCard(gridId, { id, title, tag, src, hasPreview = true }) {
  const section = document.createElement('section');
  section.className = 'demo-card';
  section.dataset.control = id;
  section.innerHTML = `
    <div class="card-head">
      <div class="card-title">
        <h3>${title}</h3>
        <code class="tag-badge">${tag}</code>
      </div>
      <span class="src-hint" title="${src}">${src}</span>
    </div>
    ${hasPreview ? '<div class="preview-bar"></div>' : ''}
    <div class="card-body"></div>
    <div class="card-foot">
      <span class="ev-pill">初始</span>
      <span class="ev-val"></span>
    </div>
  `;
  document.getElementById(gridId).append(section);
  const api = {
    el: section,
    preview: section.querySelector('.preview-bar'),
    body: section.querySelector('.card-body'),
    evPill: section.querySelector('.ev-pill'),
    evVal: section.querySelector('.ev-val'),
    status(event, text) {
      this.evPill.textContent = event;
      this.evVal.textContent = text;
    }
  };
  cards.set(id, api);
  return api;
}

function el(tag, parent, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (parent) parent.append(node);
  return node;
}

// ---------- Build Cards Once ----------
const nodes = {};

// 1. gpc-color
{
  const card = createCard('grid-basic', {
    id: 'gpc-color',
    title: '单色输入',
    tag: 'gpc-color',
    src: 'basic/color-input.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.colorPreview = el('div', box);
  nodes.colorHex = el('gpc-color', card.body);
  nodes.colorCss = el('gpc-color', card.body);
}

// 2. gpc-opacity
{
  const card = createCard('grid-basic', {
    id: 'gpc-opacity',
    title: '透明度滑块',
    tag: 'gpc-opacity',
    src: 'basic/basic.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.opacityPreview = el('div', box);
  nodes.opacityStd = el('gpc-opacity', card.body);
  const trackWrap = el('div', card.body, 'sub-block');
  el('span', trackWrap, 'sub-label').textContent = '无标签彩色透明轨道（hideLabel + color）';
  nodes.opacityTrack = el('gpc-opacity', trackWrap);
  nodes.opacityMixed = el('gpc-opacity', card.body);
}

// 3. gpc-fill-mode
{
  const card = createCard('grid-basic', {
    id: 'gpc-fill-mode',
    title: '填充方式切换',
    tag: 'gpc-fill-mode',
    src: 'basic/basic.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.fillModePreview = el('div', box);
  nodes.fillMode = el('gpc-fill-mode', card.body);
}

// 4. gpc-item-colors
{
  const card = createCard('grid-basic', {
    id: 'gpc-item-colors',
    title: '按项配色',
    tag: 'gpc-item-colors',
    src: 'basic/item-colors.js'
  });
  nodes.itemPreview = el('div', card.preview, 'swatch-row');
  nodes.itemColors = el('gpc-item-colors', card.body);
}

// 5. gpc-color-list
{
  const card = createCard('grid-basic', {
    id: 'gpc-color-list',
    title: '有序色表',
    tag: 'gpc-color-list',
    src: 'basic/color-list.js'
  });
  nodes.colorListPreview = el('div', card.preview, 'swatch-row');
  nodes.colorList = el('gpc-color-list', card.body);
}

// 6. gpc-scale-strip
{
  const card = createCard('grid-basic', {
    id: 'gpc-scale-strip',
    title: '只读色样条',
    tag: 'gpc-scale-strip',
    src: 'basic/scale-strip.js',
    hasPreview: false
  });
  const stack = el('div', card.body, 'strip-stack');
  const r1 = el('div', stack, 'strip-row');
  el('span', r1).textContent = '连续色带（sRGB 插值）';
  nodes.stripContinuous = el('gpc-scale-strip', r1);
  const r2 = el('div', stack, 'strip-row');
  el('span', r2).textContent = '非等距色标位置（0% · 28% · 100%）';
  nodes.stripCustom = el('gpc-scale-strip', r2);
  const r3 = el('div', stack, 'strip-row');
  el('span', r3).textContent = '分档离散色块（mode: "bands"）';
  nodes.stripBands = el('gpc-scale-strip', r3);
}

// 7. gpc-fill
{
  const card = createCard('grid-fill', {
    id: 'gpc-fill',
    title: '组合填充',
    tag: 'gpc-fill',
    src: 'fill/fill.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.fillPreviewEl = el('div', box);
  nodes.fill = el('gpc-fill', card.body);
}

// 8. gpc-fill-geometry
{
  const card = createCard('grid-fill', {
    id: 'gpc-fill-geometry',
    title: '渐变几何',
    tag: 'gpc-fill-geometry',
    src: 'fill/fill-geometry.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.geomPreview = el('div', box);
  nodes.geom = el('gpc-fill-geometry', card.body);
}

// 9. gpc-gradient-stops
{
  const card = createCard('grid-fill', {
    id: 'gpc-gradient-stops',
    title: '渐变色标',
    tag: 'gpc-gradient-stops',
    src: 'fill/gradient-stops.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.stopsPreview = el('div', box);
  nodes.stops = el('gpc-gradient-stops', card.body);
}

// 10. gpc-fill-layers
{
  const card = createCard('grid-fill', {
    id: 'gpc-fill-layers',
    title: '填充图层',
    tag: 'gpc-fill-layers',
    src: 'fill/layers.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.layersPreview = el('div', box);
  nodes.layers = el('gpc-fill-layers', card.body);
}

// 11. gpc-color-palette-picker
{
  const card = createCard('grid-palette', {
    id: 'gpc-color-palette-picker',
    title: '调色板选择器',
    tag: 'gpc-color-palette-picker',
    src: 'palette/palette-picker.js'
  });
  nodes.palettePickerPreview = el('div', card.preview, 'swatch-row');
  nodes.palettePicker = el('gpc-color-palette-picker', card.body);
}

// 12. gpc-color-palette-editor
{
  const card = createCard('grid-palette', {
    id: 'gpc-color-palette-editor',
    title: '分类调色板编辑器',
    tag: 'gpc-color-palette-editor',
    src: 'palette/palette-editor.js'
  });
  nodes.paletteEditorPreview = el('div', card.preview, 'swatch-row');
  nodes.paletteEditor = el('gpc-color-palette-editor', card.body);
}

// 13. gpc-color-ramp-picker
{
  const card = createCard('grid-ramp', {
    id: 'gpc-color-ramp-picker',
    title: '色带选择器',
    tag: 'gpc-color-ramp-picker',
    src: 'ramp/ramp-picker.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.rampPickerPreview = el('div', box);
  nodes.rampPicker = el('gpc-color-ramp-picker', card.body);
}

// 14. gpc-color-ramp-editor
{
  const card = createCard('grid-ramp', {
    id: 'gpc-color-ramp-editor',
    title: '色带编辑器',
    tag: 'gpc-color-ramp-editor',
    src: 'ramp/ramp-editor.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.rampEditorPreview = el('div', box);
  nodes.rampEditor = el('gpc-color-ramp-editor', card.body);
}

// 15. gpc-color-scale
{
  const card = createCard('grid-ramp', {
    id: 'gpc-color-scale',
    title: '连续色阶',
    tag: 'gpc-color-scale',
    src: 'ramp/scale.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.scalePreview = el('div', box);
  nodes.scale = el('gpc-color-scale', card.body);
}

// 16. gpc-scale-ramp
{
  const card = createCard('grid-ramp', {
    id: 'gpc-scale-ramp',
    title: '预置色带单选',
    tag: 'gpc-scale-ramp',
    src: 'ramp/scale.js'
  });
  const box = el('div', card.preview, 'checker-box');
  nodes.scaleRampPreview = el('div', box);
  nodes.scaleRamp = el('gpc-scale-ramp', card.body);
}

// 17. gpc-scale-bands
{
  const card = createCard('grid-ramp', {
    id: 'gpc-scale-bands',
    title: '分档色阶表',
    tag: 'gpc-scale-bands',
    src: 'ramp/scale-bands.js'
  });
  nodes.scaleBandsPreview = el('div', card.preview, 'swatch-row');
  nodes.scaleBands = el('gpc-scale-bands', card.body);
}

// 18. gpc-stroke
{
  const card = createCard('grid-stroke', {
    id: 'gpc-stroke',
    title: '描边设置',
    tag: 'gpc-stroke',
    src: 'composite/stroke.js'
  });
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'stroke-svg');
  svg.setAttribute('viewBox', '0 0 320 36');
  const line = document.createElementNS(svgNS, 'line');
  line.setAttribute('x1', '20');
  line.setAttribute('y1', '18');
  line.setAttribute('x2', '300');
  line.setAttribute('y2', '18');
  line.setAttribute('stroke-linecap', 'round');
  svg.append(line);
  card.preview.append(svg);
  nodes.strokeLine = line;
  nodes.stroke = el('gpc-stroke', card.body);
}

function renderSwatches(container, colors) {
  container.replaceChildren(
    ...colors.map((c) => {
      const s = document.createElement('span');
      s.className = 'swatch-pill';
      s.style.background = c;
      s.title = c;
      return s;
    })
  );
}

function applyStrokePreview(s) {
  const parsed = readColor(s.color, 'css', document.body);
  const color = parsed ? withAlpha(parsed, s.opacity) : s.color;
  nodes.strokeLine.setAttribute('stroke', color);
  nodes.strokeLine.setAttribute('stroke-width', String(Math.max(1, s.width * 2)));
  const dash = s.line === 'dashed' ? '10 6' : s.line === 'dotted' ? '2 6' : '';
  if (dash) nodes.strokeLine.setAttribute('stroke-dasharray', dash);
  else nodes.strokeLine.removeAttribute('stroke-dasharray');
}

function syncAll(eventMap = {}) {
  const d = state.disabled;

  // 1. gpc-color
  nodes.colorPreview.style.background = `linear-gradient(90deg, ${state.hexColor} 0 50%, ${state.cssColor} 50% 100%)`;
  nodes.colorHex.config = {
    label: 'HEX 主色',
    format: 'hex',
    value: state.hexColor,
    disabled: d,
    onPreview: (v) => {
      nodes.colorPreview.style.background = `linear-gradient(90deg, ${v} 0 50%, ${state.cssColor} 50% 100%)`;
      cards.get('gpc-color').status('onPreview', `hex=${v}`);
    },
    onChange: (v) => {
      state.hexColor = v;
      syncAll({ 'gpc-color': ['onChange', `hex=${v}`] });
    }
  };
  nodes.colorCss.config = {
    label: 'CSS 含透明度色',
    format: 'css',
    value: state.cssColor,
    disabled: d,
    onPreview: (v) => {
      nodes.colorPreview.style.background = `linear-gradient(90deg, ${state.hexColor} 0 50%, ${v} 50% 100%)`;
      cards.get('gpc-color').status('onPreview', `css=${v}`);
    },
    onChange: (v) => {
      state.cssColor = v;
      syncAll({ 'gpc-color': ['onChange', `css=${v}`] });
    }
  };
  cards.get('gpc-color').status(
    eventMap['gpc-color']?.[0] || '初始',
    eventMap['gpc-color']?.[1] || `${state.hexColor} · ${state.cssColor}`
  );

  // 2. gpc-opacity
  nodes.opacityPreview.style.background = `rgba(18, 106, 89, ${state.opacityTrack / 100})`;
  nodes.opacityStd.config = {
    label: '常规透明度',
    value: state.opacityStd,
    disabled: d,
    onPreview: (v) => {
      nodes.opacityPreview.style.background = `rgba(18, 106, 89, ${v / 100})`;
      cards.get('gpc-opacity').status('onPreview', `常规 ${v}%`);
    },
    onChange: (v) => {
      state.opacityStd = v;
      syncAll({ 'gpc-opacity': ['onChange', `常规 ${v}%`] });
    }
  };
  nodes.opacityTrack.config = {
    label: '彩色透明轨道',
    hideLabel: true,
    color: '#126a59',
    value: state.opacityTrack,
    disabled: d,
    onPreview: (v) => {
      nodes.opacityPreview.style.background = `rgba(18, 106, 89, ${v / 100})`;
      cards.get('gpc-opacity').status('onPreview', `轨道 ${v}%`);
    },
    onChange: (v) => {
      state.opacityTrack = v;
      syncAll({ 'gpc-opacity': ['onChange', `轨道 ${v}%`] });
    }
  };
  nodes.opacityMixed.config = {
    label: '多选混合态',
    value: state.opacityMixed,
    placeholder: '混合值',
    disabled: d,
    onChange: (v) => {
      state.opacityMixed = v;
      syncAll({ 'gpc-opacity': ['onChange', `混合态 → ${v}%`] });
    }
  };
  cards.get('gpc-opacity').status(
    eventMap['gpc-opacity']?.[0] || '初始',
    eventMap['gpc-opacity']?.[1] || `常规 ${state.opacityStd}% · 轨道 ${state.opacityTrack}%`
  );

  // 3. gpc-fill-mode
  nodes.fillModePreview.style.background =
    state.fillMode === 'solid'
      ? '#126a59'
      : 'linear-gradient(120deg, #2dd4bf, #2563eb)';
  nodes.fillMode.config = {
    label: '填充方式',
    value: state.fillMode,
    disabled: d,
    onChange: (v) => {
      state.fillMode = v;
      syncAll({ 'gpc-fill-mode': ['onChange', v] });
    }
  };
  cards.get('gpc-fill-mode').status(
    eventMap['gpc-fill-mode']?.[0] || '初始',
    eventMap['gpc-fill-mode']?.[1] || `mode=${state.fillMode}`
  );

  // 4. gpc-item-colors
  renderSwatches(nodes.itemPreview, state.items.map((i) => i.color));
  nodes.itemColors.config = {
    label: '区域系列配色（8 项可滚动）',
    selectedId: state.itemSelected,
    disabled: d,
    items: state.items,
    onSelect: (id) => {
      state.itemSelected = id;
      syncAll({ 'gpc-item-colors': ['onSelect', id] });
    },
    onPreview: (id, color) => {
      renderSwatches(
        nodes.itemPreview,
        state.items.map((i) => (i.id === id ? color : i.color))
      );
      cards.get('gpc-item-colors').status('onPreview', `${id} → ${color}`);
    },
    onChange: (id, color) => {
      state.items = state.items.map((i) =>
        i.id === id ? { ...i, color, overridden: true } : i
      );
      syncAll({ 'gpc-item-colors': ['onChange', `${id} → ${color}`] });
    },
    onReset: (id) => {
      state.items = state.items.map((i) =>
        i.id === id ? { ...i, color: i.original, overridden: false } : i
      );
      syncAll({ 'gpc-item-colors': ['onReset', id] });
    }
  };
  cards.get('gpc-item-colors').status(
    eventMap['gpc-item-colors']?.[0] || '初始',
    eventMap['gpc-item-colors']?.[1] || `选中 ${state.itemSelected}`
  );

  // 5. gpc-color-list
  renderSwatches(nodes.colorListPreview, state.colorList);
  nodes.colorList.config = {
    label: '自定义色列',
    scope: 'showcase-list',
    value: state.colorList,
    disabled: d,
    onPreview: (colors) => {
      renderSwatches(nodes.colorListPreview, colors);
      cards.get('gpc-color-list').status('onPreview', colors.join(', '));
    },
    onChange: (colors) => {
      state.colorList = colors;
      syncAll({ 'gpc-color-list': ['onChange', `${colors.length} 色`] });
    }
  };
  cards.get('gpc-color-list').status(
    eventMap['gpc-color-list']?.[0] || '初始',
    eventMap['gpc-color-list']?.[1] || `${state.colorList.length} 色`
  );

  // 6. gpc-scale-strip
  nodes.stripContinuous.config = {
    label: '连续插值色带',
    interpolation: 'srgb',
    colors: ['#a4dada', '#309bb6', '#295689']
  };
  nodes.stripCustom.config = {
    label: '非等距色带',
    interpolation: 'srgb',
    colors: ['#f8d478', '#dc6e64', '#5b21b6'],
    positions: [0, 28, 100]
  };
  nodes.stripBands.config = {
    label: '分档色带',
    mode: 'bands',
    colors: ['#e0f2fe', '#7dd3fc', '#0284c7', '#1e3a8a'],
    positions: [20, 55, 80]
  };
  cards.get('gpc-scale-strip').status('只读', '连续 / 非等距 / 分档 3 种渲染');

  // 7. gpc-fill
  const applyFillView = (val) => {
    const { bg, opacity } = fillCssPreview(val, state.fillBase);
    nodes.fillPreviewEl.style.background = bg;
    nodes.fillPreviewEl.style.opacity = String(opacity);
  };
  applyFillView(state.fillValue);
  nodes.fill.config = {
    label: '柱体填充',
    scope: 'showcase-fill',
    baseColor: state.fillBase,
    baseOpacity: 100,
    value: state.fillValue,
    immediate: true,
    disabled: d,
    onPreview: (v) => {
      applyFillView(v || state.fillValue);
      cards.get('gpc-fill').status('onPreview', v ? v.paint?.mode || 'opacity' : '撤回');
    },
    onChange: (v) => {
      state.fillValue = v;
      syncAll({ 'gpc-fill': ['onChange', `${v.paint?.mode || 'base'} · ${v.opacity ?? 100}%`] });
    }
  };
  cards.get('gpc-fill').status(
    eventMap['gpc-fill']?.[0] || '初始',
    eventMap['gpc-fill']?.[1] || `${state.fillValue.paint.mode} · ${state.fillValue.opacity}%`
  );

  // 8. gpc-fill-geometry
  const geomBg = geometryGradient(state.geomType, state.geomAngle, state.geomRadial);
  nodes.geomPreview.style.backgroundImage = geomBg;
  nodes.geom.config = {
    scope: 'showcase-geom',
    type: state.geomType,
    angle: state.geomAngle,
    radial: state.geomRadial,
    preview: geomBg,
    disabled: d,
    onPreviewAngle: (angle) => {
      nodes.geomPreview.style.backgroundImage = geometryGradient('linear', angle, state.geomRadial);
      cards.get('gpc-fill-geometry').status('onPreviewAngle', `${angle}°`);
    },
    onCancel: () => {
      nodes.geomPreview.style.backgroundImage = geomBg;
      cards.get('gpc-fill-geometry').status('onCancel', '恢复原角度');
    },
    onChange: (field, val) => {
      if (field === 'type') state.geomType = val;
      else if (field === 'angle') state.geomAngle = Number(val);
      else if (field === 'x') state.geomRadial = { ...state.geomRadial, center: [Number(val), state.geomRadial.center[1]] };
      else if (field === 'y') state.geomRadial = { ...state.geomRadial, center: [state.geomRadial.center[0], Number(val)] };
      else if (field === 'r') state.geomRadial = { ...state.geomRadial, radii: [Number(val)] };
      syncAll({ 'gpc-fill-geometry': ['onChange', `${field}=${val}`] });
    }
  };
  cards.get('gpc-fill-geometry').status(
    eventMap['gpc-fill-geometry']?.[0] || '初始',
    eventMap['gpc-fill-geometry']?.[1] || (state.geomType === 'linear' ? `linear ${state.geomAngle}°` : `radial (${state.geomRadial.center.join(',')}) r=${state.geomRadial.radii[0]}%`)
  );

  // 9. gpc-gradient-stops
  nodes.stopsPreview.style.background = cssGradientFromStops(state.gradStops, 90);
  nodes.stops.config = {
    label: '多色标编辑',
    value: state.gradStops,
    disabled: d,
    onPreview: (stops) => {
      nodes.stopsPreview.style.background = cssGradientFromStops(stops, 90);
      cards.get('gpc-gradient-stops').status('onPreview', `${stops.length} 色标`);
    },
    onChange: (stops) => {
      state.gradStops = stops;
      syncAll({ 'gpc-gradient-stops': ['onChange', `${stops.length} 色标`] });
    }
  };
  cards.get('gpc-gradient-stops').status(
    eventMap['gpc-gradient-stops']?.[0] || '初始',
    eventMap['gpc-gradient-stops']?.[1] || `${state.gradStops.length} 色标`
  );

  // 10. gpc-fill-layers
  const renderLayersBg = (list) => {
    const visible = list.filter((l) => l.visible);
    const images = visible.filter((l) => l.preview.includes('gradient')).map((l) => l.preview);
    const solid = visible.find((l) => !l.preview.includes('gradient'))?.preview || 'transparent';
    nodes.layersPreview.style.backgroundColor = solid;
    nodes.layersPreview.style.backgroundImage = images.join(', ') || 'none';
  };
  renderLayersBg(state.layers);
  nodes.layers.config = {
    label: '多层背景（顶层优先）',
    value: state.layers,
    selectedId: state.layerSelected,
    disabled: d,
    kinds: [
      { id: 'linear', label: '线性渐变' },
      { id: 'radial', label: '径向高光' },
      { id: 'solid', label: '纯色层' }
    ],
    onSelect: (id) => {
      state.layerSelected = id;
      syncAll({ 'gpc-fill-layers': ['onSelect', id] });
    },
    onAdd: (kind) => {
      const id = 'l-' + Math.random().toString(36).slice(2, 6);
      const presets = {
        linear: { label: '线性渐变', detail: '线性', preview: 'linear-gradient(120deg, rgba(16,185,129,.7), rgba(59,130,246,.7))' },
        radial: { label: '径向高光', detail: '径向', preview: 'radial-gradient(circle at 70% 30%, rgba(251,191,36,.65), transparent 60%)' },
        solid: { label: '纯色层', detail: '纯色', preview: '#1e293b' }
      };
      state.layers = [{ id, visible: true, ...presets[kind] }, ...state.layers];
      state.layerSelected = id;
      syncAll({ 'gpc-fill-layers': ['onAdd', kind] });
    },
    onChange: (rows) => {
      state.layers = rows;
      if (!rows.some((r) => r.id === state.layerSelected)) state.layerSelected = rows[0]?.id;
      syncAll({ 'gpc-fill-layers': ['onChange', `${rows.length} 层`] });
    }
  };
  cards.get('gpc-fill-layers').status(
    eventMap['gpc-fill-layers']?.[0] || '初始',
    eventMap['gpc-fill-layers']?.[1] || `${state.layers.length} 层 · 选中 ${state.layerSelected || '-'}`
  );

  // 11. gpc-color-palette-picker
  renderSwatches(nodes.palettePickerPreview, state.paletteChosen.colors);
  nodes.palettePicker.config = {
    scope: 'showcase-palette-picker',
    palettes: state.paletteLibrary,
    value: state.paletteChosen,
    disabled: d,
    onPreviewColors: (colors) => {
      renderSwatches(nodes.palettePickerPreview, colors || state.paletteChosen.colors);
      cards.get('gpc-color-palette-picker').status('onPreviewColors', colors ? `${colors.length} 色` : '撤回');
    },
    onColorsChange: (colors) => {
      state.paletteChosen = { id: 'custom', label: '自定义', colors };
      syncAll({ 'gpc-color-palette-picker': ['onColorsChange', `${colors.length} 色`] });
    },
    onPalettesChange: (palettes) => {
      state.paletteLibrary = palettes;
      syncAll({ 'gpc-color-palette-picker': ['onPalettesChange', `库 ${palettes.length} 套`] });
    },
    onChange: (preset) => {
      state.paletteChosen = preset;
      syncAll({ 'gpc-color-palette-picker': ['onChange', preset.label] });
    }
  };
  cards.get('gpc-color-palette-picker').status(
    eventMap['gpc-color-palette-picker']?.[0] || '初始',
    eventMap['gpc-color-palette-picker']?.[1] || `${state.paletteChosen.label}（${state.paletteChosen.colors.length} 色）`
  );

  // 12. gpc-color-palette-editor
  renderSwatches(nodes.paletteEditorPreview, state.paletteEditColors);
  nodes.paletteEditor.config = {
    scope: 'showcase-palette-editor',
    name: state.paletteEditName,
    value: state.paletteEditColors,
    disabled: d,
    onPreview: (colors) => {
      renderSwatches(nodes.paletteEditorPreview, colors || state.paletteEditColors);
      cards.get('gpc-color-palette-editor').status('onPreview', colors ? `${colors.length} 色` : '撤回');
    },
    onChange: (colors, name) => {
      state.paletteEditColors = colors;
      if (name != null) state.paletteEditName = name;
      syncAll({ 'gpc-color-palette-editor': ['onChange', `${state.paletteEditName}（${colors.length} 色）`] });
    }
  };
  cards.get('gpc-color-palette-editor').status(
    eventMap['gpc-color-palette-editor']?.[0] || '初始',
    eventMap['gpc-color-palette-editor']?.[1] || `${state.paletteEditName}（${state.paletteEditColors.length} 色）`
  );

  // 13. gpc-color-ramp-picker
  nodes.rampPickerPreview.style.background = cssGradientFromStops(state.rampChosen.stops, 90);
  nodes.rampPicker.config = {
    scope: 'showcase-ramp-picker',
    label: '连续色带',
    palettes: state.rampLibrary,
    value: state.rampChosen,
    disabled: d,
    onPalettesChange: (palettes) => {
      state.rampLibrary = palettes;
      syncAll({ 'gpc-color-ramp-picker': ['onPalettesChange', `库 ${palettes.length} 条`] });
    },
    onChange: (ramp) => {
      state.rampChosen = ramp;
      syncAll({ 'gpc-color-ramp-picker': ['onChange', ramp.label] });
    }
  };
  cards.get('gpc-color-ramp-picker').status(
    eventMap['gpc-color-ramp-picker']?.[0] || '初始',
    eventMap['gpc-color-ramp-picker']?.[1] || `${state.rampChosen.label}（${state.rampChosen.stops.length} 色标）`
  );

  // 14. gpc-color-ramp-editor
  nodes.rampEditorPreview.style.background = cssGradientFromStops(state.rampEditStops, 90);
  nodes.rampEditor.config = {
    scope: 'showcase-ramp-editor',
    name: state.rampEditName,
    value: state.rampEditStops,
    disabled: d,
    onPreview: (stops) => {
      nodes.rampEditorPreview.style.background = cssGradientFromStops(stops || state.rampEditStops, 90);
      cards.get('gpc-color-ramp-editor').status('onPreview', stops ? `${stops.length} 色标` : '撤回');
    },
    onChange: (stops, name) => {
      state.rampEditStops = stops;
      if (name != null) state.rampEditName = name;
      syncAll({ 'gpc-color-ramp-editor': ['onChange', `${state.rampEditName}（${stops.length} 色标）`] });
    }
  };
  cards.get('gpc-color-ramp-editor').status(
    eventMap['gpc-color-ramp-editor']?.[0] || '初始',
    eventMap['gpc-color-ramp-editor']?.[1] || `${state.rampEditName}（${state.rampEditStops.length} 色标）`
  );

  // 15. gpc-color-scale
  nodes.scalePreview.style.background = `linear-gradient(90deg, ${state.scaleVal.colors.join(', ')})`;
  nodes.scalePreview.style.opacity = state.scaleVal.show ? '1' : '0.28';
  nodes.scale.config = {
    value: state.scaleVal,
    presets: continuousPresets,
    disabled: d,
    onChange: (next, field) => {
      state.scaleVal = next;
      syncAll({ 'gpc-color-scale': ['onChange', `${field} → [${next.min}, ${next.max}]`] });
    }
  };
  cards.get('gpc-color-scale').status(
    eventMap['gpc-color-scale']?.[0] || '初始',
    eventMap['gpc-color-scale']?.[1] || `${state.scaleVal.show ? '显示' : '隐藏'} · ${state.scaleVal.min}–${state.scaleVal.max}`
  );

  // 16. gpc-scale-ramp
  nodes.scaleRampPreview.style.background = `linear-gradient(90deg, ${state.scaleRampColors.join(', ')})`;
  nodes.scaleRamp.config = {
    label: '热力色带预设',
    value: state.scaleRampColors,
    presets: continuousPresets,
    disabled: d,
    onChange: (colors, id) => {
      state.scaleRampColors = colors;
      syncAll({ 'gpc-scale-ramp': ['onChange', id] });
    }
  };
  cards.get('gpc-scale-ramp').status(
    eventMap['gpc-scale-ramp']?.[0] || '初始',
    eventMap['gpc-scale-ramp']?.[1] || `${state.scaleRampColors.length} 锚色`
  );

  // 17. gpc-scale-bands
  renderSwatches(nodes.scaleBandsPreview, state.bandColors);
  const ranges = ['≤ 30', '30 – 60', '60 – 90', '> 90'];
  const counts = [14, 29, 22, 11];
  nodes.scaleBands.config = {
    label: '分档色阶明细',
    countLabel: '格数',
    target: 'showcase-bands',
    rows: state.bandColors.map((color, i) => ({
      range: ranges[i],
      count: counts[i],
      color: {
        value: color,
        disabled: d,
        onPreview: (v) => {
          renderSwatches(
            nodes.scaleBandsPreview,
            state.bandColors.map((old, j) => (j === i ? v : old))
          );
          cards.get('gpc-scale-bands').status('onPreview', `第 ${i + 1} 档 ${v}`);
        },
        onChange: (v) => {
          state.bandColors = state.bandColors.map((old, j) => (j === i ? v : old));
          syncAll({ 'gpc-scale-bands': ['onChange', `第 ${i + 1} 档 → ${v}`] });
        }
      }
    }))
  };
  cards.get('gpc-scale-bands').status(
    eventMap['gpc-scale-bands']?.[0] || '初始',
    eventMap['gpc-scale-bands']?.[1] || `${state.bandColors.length} 档`
  );

  // 18. gpc-stroke
  applyStrokePreview(state.stroke);
  nodes.stroke.config = {
    target: 'showcase-stroke',
    width: {
      label: '线宽',
      value: state.stroke.width,
      min: 0,
      max: 12,
      step: 0.5,
      unit: 'px',
      disabled: d,
      onPreview: (w) => {
        applyStrokePreview({ ...state.stroke, width: w });
        cards.get('gpc-stroke').status('onPreview', `width=${w}px`);
      },
      onChange: (w) => {
        state.stroke = { ...state.stroke, width: w };
        syncAll({ 'gpc-stroke': ['onChange', `width=${w}px`] });
      }
    },
    line: {
      label: '线型',
      value: state.stroke.line,
      disabled: d,
      onChange: (l) => {
        state.stroke = { ...state.stroke, line: l };
        syncAll({ 'gpc-stroke': ['onChange', `line=${l}`] });
      }
    },
    color: {
      label: '描边颜色',
      value: state.stroke.color,
      disabled: d,
      onPreview: (c) => {
        applyStrokePreview({ ...state.stroke, color: c });
        cards.get('gpc-stroke').status('onPreview', `color=${c}`);
      },
      onChange: (c) => {
        state.stroke = { ...state.stroke, color: c };
        syncAll({ 'gpc-stroke': ['onChange', `color=${c}`] });
      }
    },
    opacity: {
      label: '描边透明度',
      value: state.stroke.opacity,
      disabled: d,
      onPreview: (o) => {
        applyStrokePreview({ ...state.stroke, opacity: o });
        cards.get('gpc-stroke').status('onPreview', `opacity=${o}%`);
      },
      onChange: (o) => {
        state.stroke = { ...state.stroke, opacity: o };
        syncAll({ 'gpc-stroke': ['onChange', `opacity=${o}%`] });
      }
    }
  };
  cards.get('gpc-stroke').status(
    eventMap['gpc-stroke']?.[0] || '初始',
    eventMap['gpc-stroke']?.[1] || `${state.stroke.width}px ${state.stroke.line} · ${state.stroke.color} ${state.stroke.opacity}%`
  );
}

// ---------- Header Controls ----------
const themeBtns = [...document.querySelectorAll('[data-theme-opt]')];
for (const btn of themeBtns) {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.themeOpt;
    document.documentElement.dataset.theme = mode;
    for (const b of themeBtns) b.setAttribute('aria-pressed', String(b === btn));
  });
}

const disabledBtn = document.getElementById('toggle-disabled');
disabledBtn.addEventListener('click', () => {
  state.disabled = !state.disabled;
  disabledBtn.setAttribute('aria-pressed', String(state.disabled));
  syncAll();
});

document.getElementById('reset-all').addEventListener('click', () => {
  state = initialState();
  disabledBtn.setAttribute('aria-pressed', 'false');
  syncAll();
});

syncAll();
