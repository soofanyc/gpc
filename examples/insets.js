import '../dist/index.js';

const control = document.querySelector('gpc-insets');
const frame = document.querySelector('#frame');
const plot = document.querySelector('#plot');
const defaults = { top: 32, right: 18, bottom: 28, left: 16 };
const key = 'glacier:config-panel-controls:insets:v1';
const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
function show(patch) {
  for (const [side, value] of Object.entries({ ...defaults, ...saved, ...patch })) plot.style[side] = value + 'px';
}
function apply() {
  localStorage.setItem(key, JSON.stringify(saved));
  update();
}
function update() {
  control.config = {
    label: '调整四周留白', value: { ...defaults, ...saved }, width: frame.clientWidth, height: frame.clientHeight,
    resettable: Object.keys(saved), onPreview: show,
    onChange(patch) { Object.assign(saved, patch); apply(); },
    onReset(side) { delete saved[side]; apply(); }
  };
  document.querySelector('#saved').textContent = JSON.stringify(saved, null, 2);
  show();
}
new ResizeObserver(update).observe(frame);
update();
