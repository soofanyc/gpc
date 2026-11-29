import { fillPreview, readColor } from '../dist/index.js';

const create = (tag, text) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  return el;
};
const originalColors = { 轨道交通: '#00d4ff', 地面公交: '#22e3a0', 私家车: '#ffb020', 网约车: '#9d8bff', 骑行步行: '#4da9ff' };
export const names = Object.keys(originalColors);
export function categoryColor(name, overrides) {
  return overrides[name] ?? originalColors[name];
}
const shares = [34.2, 18.6, 26.4, 12.8, 8.0];
const rates = [74, 37, 63, 71, 44, 65, 66, 55, 41, 23, 62, 59],
  counts = [62, 126, 100, 126, 48, 139, 124, 36, 78, 57, 138, 50];
const visits = [
  18400, 12200, 8600, 6400, 7200, 15800, 36200, 68400, 88600, 74200, 58600, 54200, 57800, 52400, 49800,
  53200, 62400, 84200, 91600, 76400, 58200, 44200, 32600, 24800
];

export function gradient(s) {
  const stops = s.stops.map((p) => p.color + ' ' + Number((p.offset * 100).toFixed(2)) + '%').join(', ');
  return s.geometry === 'linear'
    ? `linear-gradient(${s.angle}deg, ${stops})`
    : `radial-gradient(ellipse ${s.rx}% ${s.ry}% at ${s.cx}% ${s.cy}%, ${stops})`;
}
export function layerPaint(l) {
  if (l.kind === 'image') return 'url(/examples/' + l.texture + '.svg)';
  const color = `color-mix(in srgb, ${l.color} ${l.opacity}%, transparent)`;
  return l.kind === 'linear'
    ? `linear-gradient(${l.angle}deg, ${color}, transparent)`
    : `radial-gradient(ellipse at 22% 14%, ${color}, transparent 78%)`;
}
function layerCSS(state) {
  const layers = state.layers.filter((l) => l.visible);
  const join = (fn, fallback) => layers.map(fn).join(', ') || fallback;
  return {
    'background-color': state.base,
    'background-image': join(layerPaint, 'none'),
    'background-size': join((l) => l.size || 'auto', 'auto'),
    'background-repeat': join((l) => l.repeat || 'no-repeat', 'no-repeat'),
    'background-position': join((l) => l.position || 'center', 'center')
  };
}
export const nativeGradient = {
  type: 'linear',
  x: 0,
  y: 0,
  x2: 1,
  y2: 0,
  colorStops: [
    { offset: 0, color: '#58b4c4' },
    { offset: 1, color: '#5563a7' }
  ]
};
export const barPreview = fillPreview(nativeGradient);
function legend(labels, colors, values, selected) {
  const box = create('div');
  box.className = 'legend';
  labels.forEach((label, i) => {
    const row = create('div'),
      chip = create('i');
    chip.style.background = colors[i];
    if (label === selected) row.className = 'selected';
    row.append(chip, create('span', label));
    if (values) row.append(create('b', values[i]));
    box.append(row);
  });
  return box;
}
function graph(canvas, w, h) {
  const d = window.devicePixelRatio || 1;
  canvas.width = w * d;
  canvas.height = h * d;
  canvas.setAttribute('role', 'img');
  const c = canvas.getContext('2d');
  c.scale(d, d);
  return c;
}
function ring(s, colors = names.map(name => categoryColor(name, s.overrides))) {
  const el = create('div'),
    holder = create('div'),
    canvas = create('canvas'),
    middle = create('div');
  const focus = s.focus || names[0];
  el.className = 'donut';
  holder.className = 'plot';
  middle.className = 'center';
  const c = graph(canvas, 320, 173);
  let angle = -Math.PI / 2;
  shares.forEach((v, i) => {
    const end = angle + (Math.PI * 2 * v) / 100;
    c.beginPath();
    c.arc(160, 86, 66, angle + 0.018, end - 0.018);
    c.lineWidth = names[i] === focus ? 19 : 16;
    c.strokeStyle = colors[i];
    c.stroke();
    angle = end;
  });
  canvas.setAttribute('aria-label', '出行方式结构，' + focus + ' ' + shares[names.indexOf(focus)] + '%');
  middle.append(create('b', shares[names.indexOf(focus)].toFixed(1) + '%'), create('small', focus));
  holder.append(canvas, middle);
  el.append(
    holder,
    legend(
      names,
      colors,
      shares.map((n) => n.toFixed(1) + '%'),
      focus
    )
  );
  return el;
}
function chart(s, area) {
  const el = create('div'),
    canvas = create('canvas'),
    c = graph(canvas, 320, 171);
  const ink = getComputedStyle(document.body).color;
  c.font = '11px sans-serif';
  c.fillStyle = ink;
  c.fillText(area ? '万辆 / 小时' : '样本量', 5, 13);
  if (!area) c.fillText('转化率 %', 269, 13);
  [0, 1, 2].forEach((i) => {
    const y = 139 - i * 52;
    c.globalAlpha = 0.18;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(27, y);
    c.lineTo(288, y);
    c.stroke();
    c.globalAlpha = 1;
    c.fillText(String(i * (area ? 5 : 80)), 2, y + 3);
    if (!area) c.fillText(String(i * 50), 292, y + 3);
  });
  const line = area ? visits : rates,
    x = (i, l) => 31 + (i * 250) / (l - 1),
    y = (v) => 139 - (v / (area ? 100000 : 100)) * 103;
  if (!area)
    counts.forEach((n, i) => {
      const start = x(i, counts.length) - 5;
      const gr = c.createLinearGradient(start, 0, start + 10, 0);
      gr.addColorStop(0, '#58b4c4');
      gr.addColorStop(1, '#5563a7');
      c.fillStyle = s.bar || gr;
      c.fillRect(start, 139 - (n / 160) * 103, 10, (n / 160) * 103);
    });
  const draw = () => {
    c.beginPath();
    line.forEach((v, i) => {
      if (i) c.lineTo(x(i, line.length), y(v));
      else c.moveTo(x(i, line.length), y(v));
    });
  };
  if (area) {
    draw();
    c.lineTo(281, 139);
    c.lineTo(31, 139);
    c.closePath();
    const g = c.createLinearGradient(0, 35, 0, 139);
    g.addColorStop(0, s.areaColor);
    g.addColorStop(1, s.areaColor + '20');
    c.fillStyle = s.areaMode === 'gradient' ? g : s.areaColor;
    c.globalAlpha = s.areaOpacity / 100;
    c.fill();
    c.globalAlpha = 1;
  }
  draw();
  c.strokeStyle = area ? s.areaColor : s.line;
  c.lineWidth = 2.5;
  c.stroke();
  c.fillStyle = ink;
  (area ? ['00时', '12时', '23时'] : ['1月', '6月', '12月']).forEach((m, i) =>
    c.fillText(m, 24 + i * 126, 159)
  );
  canvas.setAttribute(
    'aria-label',
    area ? '24 小时路网流量，18 时 91600 辆/小时' : '柱线双轴，三月样本量 100，转化率 63%'
  );
  el.append(
    canvas,
    area ? legend(['今日'], [s.areaColor]) : legend(['样本量', '转化率'], [s.bar || barPreview, s.line])
  );
  return el;
}
export const heatValues = Array.from({length:21}, (_,i) => 30 + ((i % 7 * 13 + Math.floor(i / 7) * 29) % 81));
function heat(sc) {
  const box = create('div'),
    grid = create('div');
  grid.className = 'heat';
  grid.append(create('span'));
  [...'一二三四五六日'].forEach((n) => grid.append(create('span', n)));
  ['早间', '午间', '晚间'].forEach((name, h) => {
    grid.append(create('span', name));
    for (let d = 0; d < 7; d++) {
      const value = heatValues[h * 7 + d];
      const span = sc.max - sc.min || 1;
      const ratio = sc.split == null ? Math.max(0, Math.min(1, (value - sc.min) / span)) * (sc.colors.length - 1)
        : Number(value > sc.split);
      const i = Math.min(Math.floor(ratio), sc.colors.length - 2),
        fraction = ratio - i;
      const parse = (c) => {
        const hex = readColor(c, 'css', document.body)?.hex || '#888888';
        return [1, 3, 5].map((j) => parseInt(hex.slice(j, j + 2), 16));
      };
      const first = parse(sc.colors[i]),
        last = parse(sc.colors[i + 1]);
      const channels = first.map((v, k) => Math.round(v + (last[k] - v) * fraction));
      const cell = create('b', value);
      cell.style.background = 'rgb(' + channels.join(',') + ')';
      cell.style.color =
        channels[0] * 0.21 + channels[1] * 0.72 + channels[2] * 0.07 > 145 ? '#132521' : 'white';
      grid.append(cell);
    }
  });
  box.append(grid);
  if (sc.show) {
    const row = create('div'),
      bar = create('gpc-scale-strip');
    row.className = 'scale';
    bar.config = {colors:sc.colors, mode:sc.split == null ? 'continuous' : 'bands',
      positions:sc.split == null ? undefined : [Math.max(0,Math.min(100,100*(sc.split-sc.min)/(sc.max-sc.min)))]};
    row.append(create('small', sc.min), bar, create('small', sc.max));
    box.append(row);
  }
  return box;
}
export function paint(s, target) {
  const card = document.querySelector('#preview'),
    src = document.querySelector('#source');
  let source, kind, title, body, config;
  if (target === 'sector') {
    source = 'ECharts 组件';
    kind = '杭州交通';
    title = '出行方式结构';
    body = ring(s);
    config = { itemColors: s.overrides };
  } else if (target === 'palette' || target === 'palette-picker') {
    const {label,colors} = target === 'palette-picker' ? s.chosenPalette : {label:s.paletteName,colors:s.paletteColors};
    source = '共享控件';
    kind = '分类调色板';
    title = label;
    body = ring(s, names.map((_, i) => colors[i % colors.length]));
    config = {color:colors};
  } else if (['area', 'line', 'bar'].includes(target)) {
    const area = target === 'area';
    source = area ? 'ECharts 组件' : 'ECharts Canvas';
    kind = area ? '杭州交通' : 'ECharts 原图';
    title = area ? '24 小时路网流量' : '柱线双轴';
    body = chart(s, area);
    config = area
      ? {
          areaStyle: {
            color:
              s.areaMode === 'solid'
                ? s.areaColor
                : {
                    type: 'linear',
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [
                      { offset: 0, color: s.areaColor },
                      { offset: 1, color: s.areaColor + '20' }
                    ]
                  },
            opacity: s.areaOpacity / 100
          }
        }
      : target === 'line'
        ? { lineStyle: { color: s.line } }
        : { itemStyle: { color: s.bar || nativeGradient } };
  } else if (target === 'ramp' || target === 'ramp-picker') {
    const picker = target === 'ramp-picker';
    const stops = picker ? s.chosenRamp.stops : s.rampStops;
    source = '共享控件';
    kind = '连续色带';
    title = picker ? '已选色带' : s.rampName;
    body = create('div');
    body.className = 'ramp-sample';
    const strip = create('gpc-scale-strip');
    strip.config = {interpolation:'srgb', colors:stops.map(stop => stop.color),
      positions:stops.map(stop => stop.offset * 100), label:title};
    body.append(strip);
    config = picker ? s.chosenRamp : {label:s.rampName, stops};
  } else if (target === 'scale' || target === 'bands') {
    const sc = target === 'bands' ? s.bands : s[s.scope];
    source = target === 'scale' && s.scope === 'scaleNative' ? 'ECharts Canvas' : 'ECharts 组件';
    kind = '周内分布';
    title = '分时段流量';
    body = heat(sc);
    config = sc.split == null ? { visualMap: { min: sc.min, max: sc.max, show: sc.show, inRange: { color: sc.colors } } }
      : { visualMap:{type:'piecewise',pieces:[{lte:sc.split,color:sc.colors[0]},{gt:sc.split,color:sc.colors[1]}]} };
  } else {
    source = 'HTML/CSS Canvas';
    kind = '卡片背景';
    title = { css: '背景颜色', fill: '渐变填充', layers: '背景图层' }[target];
    config =
      target === 'layers'
        ? layerCSS(s)
        : target === 'css'
          ? { 'background-color': s.css }
          : { 'background-image': gradient(s) };
    body = create('div');
    body.className = 'material';
    const sample = create('div');
    for (const [k, v] of Object.entries(config)) sample.style.setProperty(k, v);
    body.append(sample);
  }
  const caption = create('div', kind);
  caption.className = 'caption';
  src.textContent = source;
  card.replaceChildren(caption, create('h3', title), body);
  document.querySelector('#current').textContent =
    source === 'HTML/CSS Canvas'
      ? Object.entries(config)
          .map(([k, v]) => k + ': ' + v + ';')
          .join('\n')
      : JSON.stringify(config, null, 2);
}
