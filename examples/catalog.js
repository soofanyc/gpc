import {
  categoricalPresets,
  continuousPresets,
  strokeLineTypes,
  typographyFontStyles,
  typographyFontWeights
} from '../dist/index.js';
import '../dist/json-editor.js';
import { assets, picture } from './image-assets.js';
import { chartThumbnail, drawings } from '../dist/image-chart-demo.js';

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
  }
];

function createState() {
  return {
    disabled: false,
    query: '',
    // inputs
    num: 16,
    numOverridden: true,
    slider: 8,
    sliderOverridden: true,
    text: '320',
    switchVal: true,
    selectVal: 'hidden',
    segmentVal: 'self',
    fontFamily: '',
    searchDemo: '',
    multiline: 'padding: 12px 16px;\nborder-radius: 8px;',
    // inspector
    sectionOpen: true,
    sectionCount: 3,
    resetCount: 0,
    locateHits: 0,
    removeHits: 0,
    filterActive: true,
    // composite
    range: { inner: 40, outer: 74 },
    typed: '60%',
    position: { x: 50, y: 45 },
    insets: { top: 24, right: 20, bottom: 28, left: 32 },
    stroke: { width: 1.5, line: 'solid', color: '#b45f43', opacity: 85 },
    corners: {
      linked: true,
      all: 8,
      values: { 'top-left': 8, 'top-right': 8, 'bottom-left': 8, 'bottom-right': 8 }
    },
    typography: {
      fontFamily: '',
      fontSize: 16,
      color: '#3d3d3a',
      fontWeight: '600',
      fontStyle: 'normal'
    },
    boxPos: { horizontal: 'center', vertical: 'middle', left: '16px', top: '12px', right: '', bottom: '' },
    // color & fill
    colorHex: '#b45f43',
    opacity: 76,
    fillMode: 'gradient',
    itemSelected: 'south',
    items: [
      { id: 'east', label: '华东', color: '#3376a4', original: '#3376a4', overridden: false },
      { id: 'south', label: '华南', color: '#b45f43', original: '#287957', overridden: true },
      { id: 'north', label: '华北', color: '#287957', original: '#287957', overridden: false }
    ],
    colorList: ['#b45f43', '#3376a4', '#287957', '#966119'],
    fillBase: {
      type: 'linear',
      x: 0,
      y: 0,
      x2: 1,
      y2: 1,
      colorStops: [
        { offset: 0, color: '#d07b5e' },
        { offset: 1, color: '#3376a4' }
      ]
    },
    fillValue: {
      paint: {
        mode: 'gradient',
        solid: '#b45f43',
        gradient: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#e5b2a1' },
            { offset: 1, color: '#b45f43' }
          ]
        }
      },
      opacity: 90
    },
    geomType: 'linear',
    geomAngle: 135,
    geomRadial: { unit: '%', center: [35, 30], radii: [70] },
    gradStops: [
      { offset: 0, color: '#f8d478' },
      { offset: 0.5, color: '#d07b5e' },
      { offset: 1, color: '#295689' }
    ],
    layers: [
      { id: 'l1', label: '径向高光', visible: true, detail: '径向', preview: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,.7), transparent 65%)' },
      { id: 'l2', label: '主渐变层', visible: true, detail: '线性', preview: 'linear-gradient(135deg, #d07b5e, #3376a4)' },
      { id: 'l3', label: '底部纯色', visible: true, detail: '纯色', preview: '#1f2a33' }
    ],
    layerSelected: 'l1',
    paletteLibrary: structuredClone(categoricalPresets),
    paletteChosen: structuredClone(categoricalPresets[0]),
    paletteEditName: '暖灰业务色',
    paletteEditColors: ['#b45f43', '#3376a4', '#287957', '#966119', '#7a5c8d'],
    rampLibrary: structuredClone(INITIAL_RAMPS),
    rampChosen: structuredClone(INITIAL_RAMPS[0]),
    rampEditName: '暖焰过渡',
    rampEditStops: structuredClone(INITIAL_RAMPS[1].stops),
    scaleVal: { show: true, min: 0, max: 100, colors: continuousPresets[0].colors },
    scaleRampColors: [...continuousPresets[0].colors],
    bandColors: ['#f8eee8', '#e5b2a1', '#d07b5e', '#954b34'],
    // gallery
    drawing: 'bar-basic',
    asset: assets[0],
    bgLayout: { size: 'cover', position: '50% 50%', repeat: 'no-repeat' },
    // json
    jsonDoc: { title: '月度营收', unit: '万元', values: [120, 148, 165, 192] }
  };
}

let state = createState();
const cards = new Map();
const nodes = {};

function el(tag, parent, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (parent) parent.append(node);
  return node;
}

function addCard(gridId, { tag, title, desc, span = 1 }) {
  const grid = document.getElementById(gridId);
  const card = el('article', grid, 'card' + (span === 2 ? ' span-2' : ''));
  card.dataset.control = tag;
  card.dataset.search = `${tag} ${title} ${desc}`.toLowerCase();
  const head = el('div', card, 'card-head');
  const titleWrap = el('div', head, 'card-title');
  el('h3', titleWrap).textContent = title;
  el('p', titleWrap).textContent = desc;
  el('code', head, 'tag-badge').textContent = tag;
  const body = el('div', card, 'card-body');
  const foot = el('div', card, 'card-foot');
  const evtLabel = el('span', foot);
  const valCode = el('code', foot);
  const api = {
    card,
    body,
    status(evt, val) {
      evtLabel.textContent = evt;
      valCode.textContent = String(val);
    }
  };
  cards.set(tag, api);
  return api;
}

// ============================================================
// 1. 基础输入与选择 (9)
// ============================================================
nodes.number = el('gpc-number', addCard('grid-inputs', { tag: 'gpc-number', title: '数字输入', desc: '步进、单位、前缀与草稿校验' }).body);
nodes.slider = el('gpc-slider', addCard('grid-inputs', { tag: 'gpc-slider', title: '范围滑杆', desc: '线性进度轨道 + 精确数字胶囊，支持实时预览与复位' }).body);
nodes.text = el('gpc-text', addCard('grid-inputs', { tag: 'gpc-text', title: '单行文本', desc: '行内前缀 + 自动隐藏单位（输入 auto 可观察）' }).body);
nodes.switch = el('gpc-switch', addCard('grid-inputs', { tag: 'gpc-switch', title: '布尔开关', desc: '语义操作底色，适配暖灰与暮色' }).body);
nodes.select = el('gpc-select', addCard('grid-inputs', { tag: 'gpc-select', title: '枚举下拉', desc: '轻底色胶囊 + 原生 Popover 选项单' }).body);
nodes.segments = el('gpc-segments', addCard('grid-inputs', { tag: 'gpc-segments', title: '分段单选', desc: '无边底槽 + 浮起卡片 + 图标支持' }).body);
nodes.fontFamily = el('gpc-font-family', addCard('grid-inputs', { tag: 'gpc-font-family', title: '字体族选择器', desc: '字形预览、悬停实时试看与自定义字体栈' }).body);
nodes.search = el('gpc-search', addCard('grid-inputs', { tag: 'gpc-search', title: '搜索框', desc: '带清空按钮与 Esc 快捷键' }).body);
nodes.multiline = el('gpc-multiline', addCard('grid-inputs', { tag: 'gpc-multiline', title: '多行文本', desc: '显式应用/重置草稿，支持代码等宽态' }).body);

// ============================================================
// 2. 字段说明与操作 (10)
// ============================================================
{
  const c = addCard('grid-inspector', { tag: 'gpc-section', title: '折叠分组（新增）', desc: '34px 轻分组头、无展开涂色与右侧操作槽' });
  nodes.section = el('gpc-section', c.body);
  nodes.section.setAttribute('first', '');
  const addAction = el('button', nodes.section, 'tool-btn');
  addAction.slot = 'actions';
  addAction.textContent = '+';
  addAction.style.height = '22px';
  addAction.style.padding = '0 7px';
  addAction.onclick = () => {
    state.sectionCount += 1;
    syncAll({ 'gpc-section': ['actions', `count=${state.sectionCount}`] });
  };
  const inner = el('div', nodes.section, 'demo-note');
  inner.textContent = '这里是折叠分组正文区域，点击右侧 + 不会收起分组。';
}
{
  const c = addCard('grid-inspector', { tag: 'gpc-field-label', title: '字段标签容器', desc: '关联外部/插槽原生输入，支持前缀与单位' });
  nodes.fieldLabel = el('gpc-field-label', c.body);
  const nativeInp = el('input', nodes.fieldLabel);
  nativeInp.slot = 'control';
  nativeInp.type = 'number';
  nativeInp.value = '48';
  nativeInp.addEventListener('input', () => cards.get('gpc-field-label').status('input', nativeInp.value + 'px'));
}
nodes.feedback = el('gpc-feedback', addCard('grid-inspector', { tag: 'gpc-feedback', title: '字段反馈', desc: 'hint / readonly / error（role=alert）提示' }).body);
{
  const c = addCard('grid-inspector', { tag: 'gpc-info-hint', title: '轻提示浮层', desc: 'i 常规说明 / ! 覆盖注意 Popover' });
  const row = el('div', c.body, 'inline-row');
  el('span', row, 'demo-note').textContent = '说明浮层：';
  nodes.infoHint = el('gpc-info-hint', row);
  el('span', row, 'demo-note').textContent = '覆盖警告：';
  nodes.infoHintWarn = el('gpc-info-hint', row);
}
{
  const c = addCard('grid-inspector', { tag: 'gpc-reset', title: '单项还原（方案 A）', desc: '静默 5px 主题点 → 悬停原位变 14px 复位箭头' });
  const row = el('div', c.body, 'inline-row');
  nodes.reset = el('gpc-reset', row);
  el('span', row, 'demo-note').textContent = '悬停左侧主题点体验原位切换';
}
{
  const c = addCard('grid-inspector', { tag: 'gpc-tag', title: '只读标签', desc: '展示对象类型或数据来源' });
  const row = el('div', c.body, 'inline-row');
  nodes.tag = el('gpc-tag', row);
  const tag2 = el('gpc-tag', row);
  tag2.config = { label: 'CSS 继承' };
}
{
  const c = addCard('grid-inspector', { tag: 'gpc-count', title: '计数徽标', desc: '等宽数字展示数量（含 0）' });
  const row = el('div', c.body, 'inline-row');
  el('span', row, 'demo-note').textContent = '已覆盖属性';
  nodes.count = el('gpc-count', row);
}
nodes.locate = el('gpc-locate', addCard('grid-inspector', { tag: 'gpc-locate', title: '定位跳转', desc: '点击跳转至对应系列或源码位置' }).body);
nodes.remove = el('gpc-remove', addCard('grid-inspector', { tag: 'gpc-remove', title: '移除操作', desc: '语义危险态图标按钮' }).body);
nodes.filterChip = el('gpc-filter-chip', addCard('grid-inspector', { tag: 'gpc-filter-chip', title: '筛选条件胶囊', desc: '展示并一键移除单个过滤条件' }).body);

// ============================================================
// 3. 组合配置 (8)
// ============================================================
nodes.stroke = el('gpc-stroke', addCard('grid-composite', { tag: 'gpc-stroke', title: '紧凑描边（2 行 + 分边弹层）', desc: '颜色透明 + 线宽线型同行，多边收入 2×2 Popover' }).body);
nodes.corners = el('gpc-corners', addCard('grid-composite', { tag: 'gpc-corners', title: '四角圆角', desc: '单行统一圆角 + 2×2 四角独立弹层、快捷预设与联动切换' }).body);
nodes.typography = el('gpc-typography', addCard('grid-composite', { tag: 'gpc-typography', title: '文字排版', desc: '字体 / 字号+颜色 / 字重+字形动态裁剪组合' }).body);
nodes.boxPosition = el('gpc-box-position', addCard('grid-composite', { tag: 'gpc-box-position', title: '盒定位（3×3 九宫格）', desc: '九宫格快捷锚点 + 可折叠四边精确边距' }).body);
nodes.range = el('gpc-range', addCard('grid-composite', { tag: 'gpc-range', title: '范围对', desc: '双字段联动校验（内半径 < 外半径）' }).body);
nodes.typedValue = el('gpc-typed-value', addCard('grid-composite', { tag: 'gpc-typed-value', title: '类型化值（数字+单位）', desc: '支持数字 + px/% 单位切换、快捷值与生效类型展示' }).body);
nodes.position = el('gpc-position', addCard('grid-composite', { tag: 'gpc-position', title: '坐标位置对', desc: 'X / Y 双轴数值与独立复位' }).body);
nodes.insets = el('gpc-insets', addCard('grid-composite', { tag: 'gpc-insets', title: '四周留白', desc: '四边拖柄 + 数值输入 + 联动/单边复位' }).body);

// ============================================================
// 4. 颜色与填充 (17)
// ============================================================
nodes.color = el('gpc-color', addCard('grid-color', { tag: 'gpc-color', title: '单色输入', desc: '轻底色一体化胶囊 + 弹窗取色器（支持 slot=value）' }).body);
nodes.opacity = el('gpc-opacity', addCard('grid-color', { tag: 'gpc-opacity', title: '透明度滑块', desc: '棋盘格透明轨道 + 百分比输入' }).body);
nodes.fillMode = el('gpc-fill-mode', addCard('grid-color', { tag: 'gpc-fill-mode', title: '填充方式切换', desc: '纯色 / 渐变切换' }).body);
nodes.itemColors = el('gpc-item-colors', addCard('grid-color', { tag: 'gpc-item-colors', title: '按项配色', desc: '按类别逐项改色与单项还原' }).body);
nodes.colorList = el('gpc-color-list', addCard('grid-color', { tag: 'gpc-color-list', title: '有序色表', desc: '拖拽排序、增删与单色编辑' }).body);
{
  const c = addCard('grid-color', { tag: 'gpc-scale-strip', title: '只读色样条', desc: '连续 sRGB / 非等距 / 分档离散色块' });
  const stack = el('div', c.body, 'strip-stack');
  const r1 = el('div', stack, 'strip-row');
  el('span', r1).textContent = '连续色带';
  nodes.strip1 = el('gpc-scale-strip', r1);
  const r2 = el('div', stack, 'strip-row');
  el('span', r2).textContent = '分档离散（mode: "bands"）';
  nodes.strip2 = el('gpc-scale-strip', r2);
}
nodes.fill = el('gpc-fill', addCard('grid-color', { tag: 'gpc-fill', title: '组合填充', desc: '纯色 / 渐变卡片展开编辑与透明度合成' }).body);
nodes.fillGeometry = el('gpc-fill-geometry', addCard('grid-color', { tag: 'gpc-fill-geometry', title: '渐变几何', desc: '线性角度 / 径向中心与半径' }).body);
nodes.gradientStops = el('gpc-gradient-stops', addCard('grid-color', { tag: 'gpc-gradient-stops', title: '渐变色标', desc: '轨道拖拽色标 + 百分比位置输入' }).body);
nodes.fillLayers = el('gpc-fill-layers', addCard('grid-color', { tag: 'gpc-fill-layers', title: '填充图层', desc: '多图层拖拽排序、显隐与增删' }).body);
nodes.fillLayers.setAttribute('compact', '');
nodes.palettePicker = el('gpc-color-palette-picker', addCard('grid-color', { tag: 'gpc-color-palette-picker', title: '调色板选择器', desc: '分类预设库选择与快速微调' }).body);
nodes.paletteEditor = el('gpc-color-palette-editor', addCard('grid-color', { tag: 'gpc-color-palette-editor', title: '调色板编辑器', desc: '命名与有序分类色编辑' }).body);
nodes.rampPicker = el('gpc-color-ramp-picker', addCard('grid-color', { tag: 'gpc-color-ramp-picker', title: '色带选择器', desc: '连续色带库切换与管理' }).body);
nodes.rampEditor = el('gpc-color-ramp-editor', addCard('grid-color', { tag: 'gpc-color-ramp-editor', title: '色带编辑器', desc: '色带名称与多色标编辑' }).body);
nodes.colorScale = el('gpc-color-scale', addCard('grid-color', { tag: 'gpc-color-scale', title: '连续色阶', desc: '显隐开关 + 上下限 + 预置色带' }).body);
nodes.scaleRamp = el('gpc-scale-ramp', addCard('grid-color', { tag: 'gpc-scale-ramp', title: '预置色带单选', desc: '单选热力/连续色带预设' }).body);
nodes.scaleBands = el('gpc-scale-bands', addCard('grid-color', { tag: 'gpc-scale-bands', title: '分档色阶表', desc: '区间、计数与逐档改色' }).body);

// ============================================================
// 5. 图片与缩略图 (3)
// ============================================================
nodes.thumbnailGallery = el('gpc-thumbnail-gallery', addCard('grid-gallery', { tag: 'gpc-thumbnail-gallery', title: '缩略图画廊', desc: '卡片式画法/模板选择弹窗' }).body);
nodes.imagePicker = el('gpc-image-picker', addCard('grid-gallery', { tag: 'gpc-image-picker', title: '图片选择器', desc: '内置图片库选择、上传与移除' }).body);
nodes.bgSettings = el('gpc-background-image-settings', addCard('grid-gallery', { tag: 'gpc-background-image-settings', title: '背景图布局设置', desc: '缩放模式 + 3×3 九宫格位置 + 平铺方式' }).body);

// ============================================================
// 6. 原生 JSON (1)
// ============================================================
{
  const c = addCard('grid-json', { tag: 'gpc-json-editor', title: '原生 JSON 编辑器', desc: '独立子入口，支持语法高亮、校验、草稿应用与只读模式', span: 2 });
  const host = el('div', c.body, 'json-host');
  nodes.jsonEditor = el('gpc-json-editor', host);
}

// ============================================================
// Sync all 47 controls
// ============================================================
function syncAll(events = {}) {
  const d = state.disabled;

  // Topbar search control
  document.getElementById('catalog-search').config = {
    label: '筛选组件',
    placeholder: '搜索 gpc-* 或中文名…',
    value: state.query,
    onChange: (q) => {
      state.query = q;
      applyFilter();
    }
  };

  // 1. Inputs
  nodes.number.config = {
    label: '字号',
    value: state.num,
    min: 8,
    max: 72,
    unit: 'px',
    disabled: d,
    onReset: state.numOverridden
      ? () => {
          state.num = 14;
          state.numOverridden = false;
          syncAll({ 'gpc-number': ['onReset', '14px'] });
        }
      : undefined,
    onChange: (v) => {
      state.num = v ?? 14;
      state.numOverridden = true;
      syncAll({ 'gpc-number': ['onChange', `${state.num}px`] });
    }
  };
  cards.get('gpc-number').status(...(events['gpc-number'] || ['当前值', `${state.num}px`]));

  nodes.slider.config = {
    label: '背景模糊',
    value: state.slider,
    min: 0,
    max: 24,
    step: 1,
    unit: 'px',
    defaultValue: 0,
    disabled: d,
    onReset: state.sliderOverridden
      ? () => {
          state.slider = 0;
          state.sliderOverridden = false;
          syncAll({ 'gpc-slider': ['onReset', '0px'] });
        }
      : undefined,
    onPreview: (v) => {
      cards.get('gpc-slider').status('onPreview', `${v}px`);
    },
    onChange: (v) => {
      state.slider = v;
      state.sliderOverridden = v !== 0;
      syncAll({ 'gpc-slider': ['onChange', `${v}px`] });
    }
  };
  cards.get('gpc-slider').status(...(events['gpc-slider'] || ['当前值', `${state.slider}px`]));

  nodes.text.config = {
    label: '宽度',
    prefix: 'W',
    unit: 'px',
    value: state.text,
    placeholder: 'auto',
    disabled: d,
    onChange: (v) => {
      state.text = v;
      syncAll({ 'gpc-text': ['onChange', v || '(空)'] });
    }
  };
  cards.get('gpc-text').status(...(events['gpc-text'] || ['当前值', state.text]));

  nodes.switch.config = {
    label: '启用平滑过渡',
    value: state.switchVal,
    disabled: d,
    onChange: (v) => {
      state.switchVal = v;
      syncAll({ 'gpc-switch': ['onChange', String(v)] });
    }
  };
  cards.get('gpc-switch').status(...(events['gpc-switch'] || ['当前值', String(state.switchVal)]));

  nodes.select.config = {
    label: '溢出处理',
    value: state.selectVal,
    disabled: d,
    options: { visible: '显示 (visible)', hidden: '裁剪 (hidden)', auto: '自动滚动 (auto)' },
    onChange: (v) => {
      state.selectVal = v;
      syncAll({ 'gpc-select': ['onChange', v] });
    }
  };
  cards.get('gpc-select').status(...(events['gpc-select'] || ['当前值', state.selectVal]));

  nodes.segments.config = {
    label: '作用范围',
    value: state.segmentVal,
    disabled: d,
    options: [
      { value: 'self', label: '当前元素' },
      { value: 'class', label: '同类元素' },
      { value: 'page', label: '整页' }
    ],
    onChange: (v) => {
      state.segmentVal = v;
      syncAll({ 'gpc-segments': ['onChange', v] });
    }
  };
  cards.get('gpc-segments').status(...(events['gpc-segments'] || ['当前值', state.segmentVal]));

  nodes.fontFamily.config = {
    label: '标题字体',
    value: state.fontFamily,
    disabled: d,
    onChange: (v) => {
      state.fontFamily = v;
      syncAll({ 'gpc-font-family': ['onChange', v || '系统默认'] });
    }
  };
  cards.get('gpc-font-family').status(...(events['gpc-font-family'] || ['当前值', state.fontFamily || '系统默认']));

  nodes.search.config = {
    label: '属性关键词',
    placeholder: '例如 border / radius',
    value: state.searchDemo,
    disabled: d,
    onChange: (v) => {
      state.searchDemo = v;
      syncAll({ 'gpc-search': ['onChange', v || '(已清空)'] });
    }
  };
  cards.get('gpc-search').status(...(events['gpc-search'] || ['当前值', state.searchDemo || '(空)']));

  nodes.multiline.config = {
    label: '自定义 CSS 声明',
    value: state.multiline,
    rows: 2,
    code: true,
    disabled: d,
    onDraft: (v) => {
      state.multiline = v;
      cards.get('gpc-multiline').status('onDraft', `${v.length} 字符`);
    },
    apply: {
      label: '应用',
      run: (v) => {
        state.multiline = v;
        syncAll({ 'gpc-multiline': ['apply', `${v.length} 字符`] });
      }
    }
  };
  cards.get('gpc-multiline').status(...(events['gpc-multiline'] || ['当前值', `${state.multiline.length} 字符`]));

  // 2. Inspector
  nodes.section.config = {
    label: '外观与边框',
    open: state.sectionOpen,
    count: state.sectionCount,
    disabled: d,
    onToggle: (open) => {
      state.sectionOpen = open;
      syncAll({ 'gpc-section': ['onToggle', open ? '展开' : '收起'] });
    },
    onReset: () => {
      state.sectionCount = 0;
      syncAll({ 'gpc-section': ['onReset', '已还原分组'] });
    }
  };
  cards.get('gpc-section').status(...(events['gpc-section'] || ['状态', state.sectionOpen ? '展开' : '收起']));

  nodes.fieldLabel.config = { label: '内边距', prefix: 'P', unit: 'px', source: '卡片样式' };
  const flInput = nodes.fieldLabel.querySelector('input');
  if (flInput) flInput.disabled = d;
  cards.get('gpc-field-label').status('插槽', `value=${flInput?.value ?? ''}px`);

  nodes.feedback.config = { kind: 'error', text: '内半径须小于外半径（当前输入无效）。' };
  cards.get('gpc-feedback').status('类型', 'kind=error');

  nodes.infoHint.config = {
    kind: 'info',
    title: '生效来源',
    text: '当前值继承自页面基础样式，修改后将只覆盖选中元素。',
    meta: ['selector: .card', 'property: border-radius'],
    disabled: d
  };
  nodes.infoHintWarn.config = {
    kind: 'warn',
    title: '媒体查询覆盖',
    text: '窄屏断点存在更高优先级规则，此处修改在桌面端生效。',
    disabled: d
  };
  cards.get('gpc-info-hint').status('模式', 'info + warn');

  nodes.reset.config = {
    label: '圆角',
    disabled: d,
    onReset: () => {
      state.resetCount += 1;
      syncAll({ 'gpc-reset': ['onReset', `触发 ${state.resetCount} 次`] });
    }
  };
  cards.get('gpc-reset').status(...(events['gpc-reset'] || ['状态', '方案 A（5px 点 → 箭头）']));

  nodes.tag.config = { label: '组件实例' };
  cards.get('gpc-tag').status('只读', '2 枚标签');

  nodes.count.config = { value: 6, label: '已覆盖属性数量' };
  cards.get('gpc-count').status('只读', 'value=6');

  nodes.locate.config = {
    label: 'styles/card.css:42',
    disabled: d,
    onLocate: () => {
      state.locateHits += 1;
      syncAll({ 'gpc-locate': ['onLocate', `跳转 ${state.locateHits} 次`] });
    }
  };
  cards.get('gpc-locate').status(...(events['gpc-locate'] || ['回调', '点击触发定位']));

  nodes.remove.config = {
    label: '移出「主推产品」系列',
    disabled: d,
    onRemove: () => {
      state.removeHits += 1;
      syncAll({ 'gpc-remove': ['onRemove', `触发 ${state.removeHits} 次`] });
    }
  };
  cards.get('gpc-remove').status(...(events['gpc-remove'] || ['回调', '点击移出项']));

  nodes.filterChip.config = {
    label: state.filterActive ? '销量 ≥ 50' : '已移除（点击重置恢复）',
    disabled: d || !state.filterActive,
    onRemove: () => {
      state.filterActive = false;
      syncAll({ 'gpc-filter-chip': ['onRemove', '条件已移除'] });
    }
  };
  cards.get('gpc-filter-chip').status(...(events['gpc-filter-chip'] || ['状态', state.filterActive ? '生效中' : '已移除']));

  // 3. Composite
  nodes.stroke.config = {
    target: 'catalog-stroke',
    width: {
      value: state.stroke.width,
      min: 0,
      max: 12,
      step: 0.5,
      disabled: d,
      onChange: (v) => {
        state.stroke.width = v ?? 0;
        syncAll({ 'gpc-stroke': ['width', `${state.stroke.width}px`] });
      },
      onReset: () => {
        state.stroke.width = 1;
        syncAll({ 'gpc-stroke': ['reset', '1px'] });
      }
    },
    line: {
      value: state.stroke.line,
      options: strokeLineTypes,
      disabled: d,
      onChange: (v) => {
        state.stroke.line = v;
        syncAll({ 'gpc-stroke': ['line', v] });
      }
    },
    color: {
      value: state.stroke.color,
      disabled: d,
      onChange: (v) => {
        state.stroke.color = v;
        syncAll({ 'gpc-stroke': ['color', v] });
      }
    },
    opacity: {
      value: state.stroke.opacity,
      disabled: d,
      onChange: (v) => {
        state.stroke.opacity = v;
        syncAll({ 'gpc-stroke': ['opacity', `${v}%`] });
      }
    }
  };
  cards.get('gpc-stroke').status(...(events['gpc-stroke'] || ['当前值', `${state.stroke.width}px ${state.stroke.line} ${state.stroke.color}`]));

  nodes.corners.config = {
    target: 'catalog-corners',
    label: '圆角',
    disabled: d,
    linked: state.corners.linked,
    onToggleLinked: (next) => {
      state.corners.linked = next;
      syncAll({ 'gpc-corners': ['linked', next ? '四角联动' : '四角独立'] });
    },
    all: {
      label: '圆角',
      value: state.corners.all,
      onChange: (v) => {
        const val = v ?? 0;
        state.corners.all = val;
        for (const k of Object.keys(state.corners.values)) state.corners.values[k] = val;
        syncAll({ 'gpc-corners': ['all', `${val}px`] });
      }
    },
    presets: [
      {
        label: '直角',
        active: state.corners.linked && state.corners.all === 0,
        onSelect: () => {
          state.corners.linked = true;
          state.corners.all = 0;
          for (const k of Object.keys(state.corners.values)) state.corners.values[k] = 0;
          syncAll({ 'gpc-corners': ['preset', '0px'] });
        }
      },
      {
        label: '顶圆角',
        active:
          !state.corners.linked &&
          state.corners.values['top-left'] === 6 &&
          state.corners.values['top-right'] === 6 &&
          state.corners.values['bottom-left'] === 0 &&
          state.corners.values['bottom-right'] === 0,
        onSelect: () => {
          state.corners.linked = false;
          state.corners.values = { 'top-left': 6, 'top-right': 6, 'bottom-left': 0, 'bottom-right': 0 };
          syncAll({ 'gpc-corners': ['preset', '6/6/0/0'] });
        }
      },
      {
        label: '全圆',
        active: state.corners.linked && state.corners.all === 999,
        onSelect: () => {
          state.corners.linked = true;
          state.corners.all = 999;
          for (const k of Object.keys(state.corners.values)) state.corners.values[k] = 999;
          syncAll({ 'gpc-corners': ['preset', '999px'] });
        }
      }
    ],
    corners: [
      ['top-left', '左上'],
      ['top-right', '右上'],
      ['bottom-left', '左下'],
      ['bottom-right', '右下']
    ].map(([key, label]) => ({
      key,
      label,
      value: state.corners.values[key],
      onChange: (v) => {
        state.corners.values[key] = v ?? 0;
        state.corners.linked = false;
        syncAll({ 'gpc-corners': [key, `${v ?? 0}px`] });
      }
    }))
  };
  cards.get('gpc-corners').status(
    ...(events['gpc-corners'] || ['当前值', Object.values(state.corners.values).join('/') + 'px'])
  );

  nodes.typography.config = {
    target: 'catalog-typo',
    disabled: d,
    fontFamily: {
      value: state.typography.fontFamily,
      onChange: (v) => {
        state.typography.fontFamily = v;
        syncAll({ 'gpc-typography': ['fontFamily', v || '默认'] });
      }
    },
    fontSize: {
      value: state.typography.fontSize,
      onChange: (v) => {
        state.typography.fontSize = v ?? 14;
        syncAll({ 'gpc-typography': ['fontSize', `${state.typography.fontSize}px`] });
      }
    },
    color: {
      value: state.typography.color,
      onChange: (v) => {
        state.typography.color = v;
        syncAll({ 'gpc-typography': ['color', v] });
      }
    },
    fontWeight: {
      value: state.typography.fontWeight,
      options: typographyFontWeights,
      onChange: (v) => {
        state.typography.fontWeight = v;
        syncAll({ 'gpc-typography': ['fontWeight', v] });
      }
    },
    fontStyle: {
      value: state.typography.fontStyle,
      options: typographyFontStyles,
      onChange: (v) => {
        state.typography.fontStyle = v;
        syncAll({ 'gpc-typography': ['fontStyle', v] });
      }
    }
  };
  cards.get('gpc-typography').status(...(events['gpc-typography'] || ['当前值', `${state.typography.fontSize}px / ${state.typography.fontWeight}`]));

  nodes.boxPosition.config = {
    label: '图例锚点',
    disabled: d,
    value: { horizontal: state.boxPos.horizontal, vertical: state.boxPos.vertical },
    onChange: (next) => {
      state.boxPos = { ...state.boxPos, ...next };
      syncAll({ 'gpc-box-position': ['anchor', `${next.horizontal}/${next.vertical}`] });
    },
    edges: {
      left: { value: state.boxPos.left, onChange: (v) => { state.boxPos.left = v ?? ''; syncAll({ 'gpc-box-position': ['left', v ?? ''] }); } },
      top: { value: state.boxPos.top, onChange: (v) => { state.boxPos.top = v ?? ''; syncAll({ 'gpc-box-position': ['top', v ?? ''] }); } },
      right: { value: state.boxPos.right, onChange: (v) => { state.boxPos.right = v ?? ''; syncAll({ 'gpc-box-position': ['right', v ?? ''] }); } },
      bottom: { value: state.boxPos.bottom, onChange: (v) => { state.boxPos.bottom = v ?? ''; syncAll({ 'gpc-box-position': ['bottom', v ?? ''] }); } }
    }
  };
  cards.get('gpc-box-position').status(...(events['gpc-box-position'] || ['锚点', `${state.boxPos.horizontal} / ${state.boxPos.vertical}`]));

  nodes.range.config = {
    label: '环图半径',
    disabled: d,
    fields: [
      { key: 'inner', label: '内半径', unit: '%', min: 0, max: 100, defaultValue: 40, value: state.range.inner },
      { key: 'outer', label: '外半径', unit: '%', min: 0, max: 100, defaultValue: 74, value: state.range.outer }
    ],
    validatePair: (a, b) => (a < b ? '' : '内半径须小于外半径。'),
    onChange: (k, v) => {
      state.range[k] = v;
      syncAll({ 'gpc-range': [k, `${v}%`] });
    }
  };
  cards.get('gpc-range').status(...(events['gpc-range'] || ['当前值', `${state.range.inner}% – ${state.range.outer}%`]));

  nodes.typedValue.config = {
    label: '柱宽',
    format: 'number-unit',
    units: [
      { value: 'px', label: 'px', asNumber: true, min: 0 },
      { value: '%', label: '%', min: 0, max: 100 }
    ],
    value: state.typed,
    presets: [24, '60%', { label: '自动', value: undefined }],
    showType: true,
    disabled: d,
    onReset: state.typed !== undefined && state.typed !== '' ? () => {
      state.typed = undefined;
      syncAll({ 'gpc-typed-value': ['onReset', '自动'] });
    } : undefined,
    onChange: (v) => {
      state.typed = v;
      syncAll({ 'gpc-typed-value': ['onChange', v == null ? '自动' : String(v)] });
    }
  };
  cards.get('gpc-typed-value').status(...(events['gpc-typed-value'] || ['当前值', state.typed == null ? '自动' : String(state.typed)]));

  nodes.position.config = {
    label: '中心坐标',
    disabled: d,
    fields: [
      { key: 'x', label: '水平 X', unit: '%', value: state.position.x },
      { key: 'y', label: '垂直 Y', unit: '%', value: state.position.y }
    ],
    onChange: (k, v) => {
      state.position[k] = v;
      syncAll({ 'gpc-position': [k, `${v}%`] });
    }
  };
  cards.get('gpc-position').status(...(events['gpc-position'] || ['当前值', `(${state.position.x}%, ${state.position.y}%)`]));

  nodes.insets.config = {
    label: '四周留白',
    width: 240,
    height: 160,
    value: state.insets,
    disabled: d,
    onChange: (patch) => {
      state.insets = { ...state.insets, ...patch };
      syncAll({ 'gpc-insets': ['onChange', JSON.stringify(patch)] });
    }
  };
  cards.get('gpc-insets').status(
    ...(events['gpc-insets'] || ['当前值', `${state.insets.top}/${state.insets.right}/${state.insets.bottom}/${state.insets.left}`])
  );

  // 4. Color & Fill (17)
  nodes.color.config = {
    label: '主强调色',
    format: 'css',
    value: state.colorHex,
    disabled: d,
    onChange: (v) => {
      state.colorHex = v;
      syncAll({ 'gpc-color': ['onChange', v] });
    }
  };
  cards.get('gpc-color').status(...(events['gpc-color'] || ['当前值', state.colorHex]));

  nodes.opacity.config = {
    label: '不透明度',
    value: state.opacity,
    color: state.colorHex,
    disabled: d,
    onChange: (v) => {
      state.opacity = v;
      syncAll({ 'gpc-opacity': ['onChange', `${v}%`] });
    }
  };
  cards.get('gpc-opacity').status(...(events['gpc-opacity'] || ['当前值', `${state.opacity}%`]));

  nodes.fillMode.config = {
    label: '填充方式',
    value: state.fillMode,
    disabled: d,
    onChange: (v) => {
      state.fillMode = v;
      syncAll({ 'gpc-fill-mode': ['onChange', v] });
    }
  };
  cards.get('gpc-fill-mode').status(...(events['gpc-fill-mode'] || ['当前值', state.fillMode]));

  nodes.itemColors.config = {
    label: '区域配色',
    selectedId: state.itemSelected,
    items: state.items,
    disabled: d,
    onSelect: (id) => {
      state.itemSelected = id;
      syncAll({ 'gpc-item-colors': ['onSelect', id] });
    },
    onChange: (id, color) => {
      state.items = state.items.map((it) => (it.id === id ? { ...it, color, overridden: true } : it));
      syncAll({ 'gpc-item-colors': ['onChange', `${id} → ${color}`] });
    },
    onReset: (id) => {
      state.items = state.items.map((it) => (it.id === id ? { ...it, color: it.original, overridden: false } : it));
      syncAll({ 'gpc-item-colors': ['onReset', id] });
    }
  };
  cards.get('gpc-item-colors').status(...(events['gpc-item-colors'] || ['选中', state.itemSelected]));

  nodes.colorList.config = {
    label: '有序色列',
    scope: 'catalog-list',
    value: state.colorList,
    disabled: d,
    onChange: (colors) => {
      state.colorList = colors;
      syncAll({ 'gpc-color-list': ['onChange', `${colors.length} 色`] });
    }
  };
  cards.get('gpc-color-list').status(...(events['gpc-color-list'] || ['数量', `${state.colorList.length} 色`]));

  nodes.strip1.config = { label: '连续色带', interpolation: 'srgb', colors: ['#f8d478', '#d07b5e', '#295689'] };
  nodes.strip2.config = { label: '分档色带', mode: 'bands', colors: ['#f8eee8', '#e5b2a1', '#b45f43', '#402a22'], positions: [25, 55, 80] };
  cards.get('gpc-scale-strip').status('只读', '连续 + 分档');

  nodes.fill.config = {
    label: '卡片背景填充',
    scope: 'catalog-fill',
    baseColor: state.fillBase,
    baseOpacity: 100,
    value: state.fillValue,
    immediate: true,
    disabled: d,
    onChange: (v) => {
      state.fillValue = v;
      syncAll({ 'gpc-fill': ['onChange', `${v.paint?.mode || 'base'} · ${v.opacity ?? 100}%`] });
    }
  };
  cards.get('gpc-fill').status(...(events['gpc-fill'] || ['当前值', `${state.fillValue.paint.mode} · ${state.fillValue.opacity}%`]));

  nodes.fillGeometry.config = {
    scope: 'catalog-geom',
    type: state.geomType,
    angle: state.geomAngle,
    radial: state.geomRadial,
    preview: `linear-gradient(${state.geomAngle}deg, #f8d478, #b45f43)`,
    disabled: d,
    onChange: (field, val) => {
      if (field === 'type') state.geomType = val;
      else if (field === 'angle') state.geomAngle = Number(val);
      syncAll({ 'gpc-fill-geometry': ['onChange', `${field}=${val}`] });
    }
  };
  cards.get('gpc-fill-geometry').status(...(events['gpc-fill-geometry'] || ['当前值', `${state.geomType} ${state.geomAngle}°`]));

  nodes.gradientStops.config = {
    label: '渐变色标',
    value: state.gradStops,
    disabled: d,
    onChange: (stops) => {
      state.gradStops = stops;
      syncAll({ 'gpc-gradient-stops': ['onChange', `${stops.length} 色标`] });
    }
  };
  cards.get('gpc-gradient-stops').status(...(events['gpc-gradient-stops'] || ['数量', `${state.gradStops.length} 色标`]));

  nodes.fillLayers.config = {
    label: '背景图层',
    value: state.layers,
    selectedId: state.layerSelected,
    disabled: d,
    onSelect: (id) => {
      state.layerSelected = id;
      syncAll({ 'gpc-fill-layers': ['onSelect', id] });
    },
    onChange: (rows) => {
      state.layers = rows;
      syncAll({ 'gpc-fill-layers': ['onChange', `${rows.length} 层`] });
    }
  };
  cards.get('gpc-fill-layers').status(...(events['gpc-fill-layers'] || ['数量', `${state.layers.length} 层`]));

  nodes.palettePicker.config = {
    scope: 'catalog-pal-picker',
    palettes: state.paletteLibrary,
    value: state.paletteChosen,
    disabled: d,
    onChange: (preset) => {
      state.paletteChosen = preset;
      syncAll({ 'gpc-color-palette-picker': ['onChange', preset.label] });
    },
    onColorsChange: (colors) => {
      state.paletteChosen = { id: 'custom', label: '自定义', colors };
      syncAll({ 'gpc-color-palette-picker': ['colors', `${colors.length} 色`] });
    },
    onPalettesChange: (p) => {
      state.paletteLibrary = p;
      syncAll({ 'gpc-color-palette-picker': ['library', `${p.length} 套`] });
    }
  };
  cards.get('gpc-color-palette-picker').status(...(events['gpc-color-palette-picker'] || ['当前', state.paletteChosen.label]));

  nodes.paletteEditor.config = {
    scope: 'catalog-pal-editor',
    name: state.paletteEditName,
    value: state.paletteEditColors,
    disabled: d,
    onChange: (colors, name) => {
      state.paletteEditColors = colors;
      if (name != null) state.paletteEditName = name;
      syncAll({ 'gpc-color-palette-editor': ['onChange', `${state.paletteEditName} (${colors.length})`] });
    }
  };
  cards.get('gpc-color-palette-editor').status(...(events['gpc-color-palette-editor'] || ['当前', `${state.paletteEditName} (${state.paletteEditColors.length})`]));

  nodes.rampPicker.config = {
    scope: 'catalog-ramp-picker',
    label: '连续色带',
    palettes: state.rampLibrary,
    value: state.rampChosen,
    disabled: d,
    onChange: (ramp) => {
      state.rampChosen = ramp;
      syncAll({ 'gpc-color-ramp-picker': ['onChange', ramp.label] });
    },
    onPalettesChange: (p) => {
      state.rampLibrary = p;
      syncAll({ 'gpc-color-ramp-picker': ['library', `${p.length} 条`] });
    }
  };
  cards.get('gpc-color-ramp-picker').status(...(events['gpc-color-ramp-picker'] || ['当前', state.rampChosen.label]));

  nodes.rampEditor.config = {
    scope: 'catalog-ramp-editor',
    name: state.rampEditName,
    value: state.rampEditStops,
    disabled: d,
    onChange: (stops, name) => {
      state.rampEditStops = stops;
      if (name != null) state.rampEditName = name;
      syncAll({ 'gpc-color-ramp-editor': ['onChange', `${state.rampEditName} (${stops.length})`] });
    }
  };
  cards.get('gpc-color-ramp-editor').status(...(events['gpc-color-ramp-editor'] || ['当前', `${state.rampEditName} (${state.rampEditStops.length})`]));

  nodes.colorScale.config = {
    value: state.scaleVal,
    presets: continuousPresets,
    disabled: d,
    onChange: (next, field) => {
      state.scaleVal = next;
      syncAll({ 'gpc-color-scale': [field, `[${next.min}, ${next.max}]`] });
    }
  };
  cards.get('gpc-color-scale').status(...(events['gpc-color-scale'] || ['范围', `${state.scaleVal.min} – ${state.scaleVal.max}`]));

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
  cards.get('gpc-scale-ramp').status(...(events['gpc-scale-ramp'] || ['锚色', `${state.scaleRampColors.length} 色`]));

  const bandRanges = ['≤ 30', '30 – 60', '60 – 90', '> 90'];
  const bandCounts = [12, 26, 19, 8];
  nodes.scaleBands.config = {
    label: '分档色阶',
    countLabel: '数量',
    target: 'catalog-bands',
    rows: state.bandColors.map((color, i) => ({
      range: bandRanges[i],
      count: bandCounts[i],
      color: {
        value: color,
        disabled: d,
        onChange: (v) => {
          state.bandColors = state.bandColors.map((old, j) => (j === i ? v : old));
          syncAll({ 'gpc-scale-bands': [`第 ${i + 1} 档`, v] });
        }
      }
    }))
  };
  cards.get('gpc-scale-bands').status(...(events['gpc-scale-bands'] || ['分档', `${state.bandColors.length} 档`]));

  // 5. Gallery (3)
  nodes.thumbnailGallery.config = {
    label: '图表画法',
    title: '选择图表画法',
    hint: `${drawings.length} 种`,
    value: state.drawing,
    items: drawings,
    disabled: d,
    renderPreview: chartThumbnail,
    onChange: (id) => {
      state.drawing = id;
      syncAll({ 'gpc-thumbnail-gallery': ['onChange', id] });
    }
  };
  cards.get('gpc-thumbnail-gallery').status(...(events['gpc-thumbnail-gallery'] || ['当前', state.drawing]));

  nodes.imagePicker.config = {
    label: '背景图片',
    value: state.asset,
    items: assets,
    disabled: d,
    renderPreview: picture,
    onChange: (next) => {
      state.asset = next;
      syncAll({ 'gpc-image-picker': ['onChange', next?.label || '无'] });
    },
    onRemove: () => {
      state.asset = null;
      syncAll({ 'gpc-image-picker': ['onRemove', '已清除'] });
    }
  };
  cards.get('gpc-image-picker').status(...(events['gpc-image-picker'] || ['当前', state.asset?.label || '未选择']));

  nodes.bgSettings.config = {
    value: state.bgLayout,
    disabled: d || !state.asset,
    onChange: (next, field) => {
      state.bgLayout = next;
      syncAll({ 'gpc-background-image-settings': [field, next[field]] });
    }
  };
  cards.get('gpc-background-image-settings').status(
    ...(events['gpc-background-image-settings'] || ['当前', `${state.bgLayout.size} · ${state.bgLayout.position}`])
  );

  // 6. Native JSON (1)
  nodes.jsonEditor.config = {
    value: state.jsonDoc,
    path: 'chart.dataset',
    readOnly: d,
    cleanLabel: '与原对象一致',
    applyLabel: '应用 JSON',
    cancelLabel: '重置草稿',
    context: { label: '字段', items: ['title', 'unit', 'values'] },
    onApply: (next) => {
      state.jsonDoc = next;
      syncAll({ 'gpc-json-editor': ['onApply', `${JSON.stringify(next).length}B`] });
    },
    onCancel: () => {
      syncAll({ 'gpc-json-editor': ['onCancel', '恢复草稿'] });
    }
  };
  cards.get('gpc-json-editor').status(...(events['gpc-json-editor'] || ['体积', `${JSON.stringify(state.jsonDoc).length} bytes`]));
}

// ============================================================
// Theme, Search Filter & Global Actions
// ============================================================
function setTheme(themeId) {
  const id = themeId === 'frost-dusk' ? 'frost-dusk' : 'wireframe-mono';
  document.documentElement.dataset.theme = id;
  document.documentElement.dataset.appearance = id === 'frost-dusk' ? 'dark' : 'light';
  for (const btn of document.querySelectorAll('[data-theme-id]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeId === id));
  }
}

function applyFilter() {
  const q = state.query.trim().toLowerCase();
  let visibleCards = 0;
  for (const group of document.querySelectorAll('section.group')) {
    let groupVisible = 0;
    for (const card of group.querySelectorAll('.card')) {
      const hit = !q || card.dataset.search.includes(q);
      card.hidden = !hit;
      if (hit) groupVisible += 1;
    }
    group.hidden = groupVisible === 0;
    visibleCards += groupVisible;
  }
  document.getElementById('empty-state').hidden = visibleCards > 0;
  document.getElementById('total-count').textContent = q
    ? `匹配 ${visibleCards} / ${cards.size} 个组件`
    : `${cards.size} 个组件 · 6 组`;
}

for (const btn of document.querySelectorAll('[data-theme-id]')) {
  btn.addEventListener('click', () => setTheme(btn.dataset.themeId));
}

const disabledBtn = document.getElementById('toggle-disabled');
disabledBtn.addEventListener('click', () => {
  state.disabled = !state.disabled;
  disabledBtn.setAttribute('aria-pressed', String(state.disabled));
  syncAll();
});

document.getElementById('reset-all').addEventListener('click', () => {
  state = createState();
  disabledBtn.setAttribute('aria-pressed', 'false');
  syncAll();
  applyFilter();
});

const initialTheme = new URLSearchParams(location.search).get('theme');
setTheme(initialTheme || 'wireframe-mono');
syncAll();
applyFilter();
