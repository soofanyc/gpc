import '../dist/index.js';
import { drawings, chartThumbnail } from '../dist/image-chart-demo.js';

const assets = [
  ['coast', '海岸等高线', 'coast.svg', 208, 144, '110px auto'],
  ['port', '港区夜景', 'port-coldchain.webp', 720, 408],
  ['cup', '陶杯插画', 'cup-original.svg', 800, 600],
  ['dots', '点阵底图', 'dots.svg', 24, 24, '22px 22px'],
  ['linen', '斜纹底图', 'linen.svg', 24, 24, '21px 21px'],
  ['grid', '工程方格', 'blueprint.svg', 48, 48, '34px 34px']
].map(([id, label, path, width, height, tileSize]) => ({
  id,
  label,
  path,
  src: './' + path,
  width,
  height,
  tileSize
}));

const key = 'glacier:examples:background-and-gallery:1';
const defaults = {
  assetId: 'coast',
  drawing: 'bar-basic',
  layout: { size: 'auto', position: '50% 50%', repeat: 'repeat' }
};
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {}
const state = { ...defaults, ...saved };
let asset = assets.find((item) => item.id === state.assetId) ?? null;
if (!drawings.some((item) => item.id === state.drawing)) state.drawing = defaults.drawing;
const picker = document.querySelector('gpc-image-picker');
const settings = document.querySelector('gpc-background-image-settings');
const gallery = document.querySelector('gpc-thumbnail-gallery');
const chart = document.querySelector('#chart');
const wallpaper = document.querySelector('#wallpaper');

function remember() {
  // Uploaded files in this example live only in this document.
  const assetId = asset?.uploaded ? null : (asset?.id ?? null);
  localStorage.setItem(key, JSON.stringify({ ...state, assetId }));
}
function picture(item) {
  const thumb = document.createElement('span');
  thumb.style.backgroundColor = item.id === 'cup' ? '#e8e4d8' : '#18383c';
  thumb.style.backgroundImage = 'url("' + item.src + '")';
  thumb.style.backgroundPosition = 'center';
  thumb.style.backgroundSize = item.tileSize ?? (item.id === 'cup' ? 'contain' : 'cover');
  thumb.style.backgroundRepeat = item.tileSize ? 'repeat' : 'no-repeat';
  return thumb;
}
function changeAsset(next) {
  asset = next;
  renderBackground();
  remember();
}
function upload(file, dimensions) {
  const src = URL.createObjectURL(file);
  const next = {
    id: src,
    label: file.name,
    path: file.name,
    src,
    type: file.type,
    ...dimensions,
    uploaded: true
  };
  assets.push(next);
  changeAsset(next);
}
function paintLayout(layout) {
  wallpaper.style.backgroundSize = layout.size;
  wallpaper.style.backgroundPosition = layout.position;
  wallpaper.style.backgroundRepeat = layout.repeat;
}
function renderBackground() {
  wallpaper.style.backgroundImage = asset ? 'url("' + asset.src + '")' : 'none';
  paintLayout(state.layout);
  wallpaper.parentElement.dataset.photo = String(!!asset && !asset.tileSize);
  picker.config = {
    label: '背景图片',
    value: asset,
    items: assets,
    renderPreview: picture,
    onChange: changeAsset,
    onUpload: upload,
    onRemove: () => changeAsset(null)
  };
  settings.config = {
    value: state.layout,
    disabled: !asset,
    onPreview: paintLayout,
    onChange: (next) => {
      state.layout = next;
      renderBackground();
      remember();
    }
  };
}
function renderDrawing() {
  const current = drawings.find((item) => item.id === state.drawing);
  gallery.config = {
    label: '图表类型',
    title: '选择图表画法',
    hint: '12 种画法',
    value: current.id,
    items: drawings,
    renderPreview: chartThumbnail,
    onChange: (id) => {
      state.drawing = id;
      renderDrawing();
      remember();
    }
  };
  chart.setAttribute('drawing', current.id);
  chart.setAttribute('aria-label', '月度渠道订单，' + current.label);
  const names = current.id === 'bar-negative' ? ['门店多于商城', '商城多于门店'] : ['门店收银', '商城支付'];
  document.querySelector('#legend').replaceChildren(
    ...names.map((name) => {
      const span = document.createElement('span');
      span.textContent = name;
      return span;
    })
  );
  document.querySelector('#unit').textContent = current.id.startsWith('stacked-percent-')
    ? '订单占比（%）'
    : '订单数（单）';
}
renderBackground();
renderDrawing();
