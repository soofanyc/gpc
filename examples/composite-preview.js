/** Draw the effect of the current field values using the dimensions of the preview. */
export function mountPreview({ $, def, caseId, value, caseValue }) {
  const fmt = (n) => String(Number(n.toFixed(2)));
  const make = (tag) => document.createElement(tag);
  const ns = 'http://www.w3.org/2000/svg',
    ink = 'var(--cf-ink)',
    muted = 'var(--cf-sub)',
    line = 'var(--cf-line)',
    teal = 'var(--cf-teal)',
    wash = 'var(--cf-wash)';
  function svgNode(tag, attrs, text) {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  }
  function draw() {
    const d = def(),
      id = caseId(),
      stage = $('stage'),
      w = stage.clientWidth,
      h = stage.clientHeight;
    if (w < 1 || h < 1) return;
    const svg = svgNode('svg', { viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true' });
    const add = (tag, attrs, text) => svg.append(svgNode(tag, attrs, text));
    const rect = (x, y, width, height, fill, extra = {}) =>
      add('rect', { x, y, width, height, fill, ...extra });
    const rule = (x1, y1, x2, y2, stroke = line, dash) =>
      add('line', {
        x1,
        y1,
        x2,
        y2,
        stroke,
        'stroke-width': 1,
        ...(dash ? { 'stroke-dasharray': dash } : {})
      });
    const word = (x, y, content, anchor = 'start', color = muted) =>
      add('text', { x, y, 'text-anchor': anchor, style: 'fill:' + color }, content);
    const dot = (x, y, r, fill) => add('circle', { cx: x, cy: y, r, fill });
    let name = '',
      reading = '';
    function donut(cx, cy, rIn, rOut) {
      const parts = [
        ['rail', 34.2],
        ['bus', 18.6],
        ['car', 26.4],
        ['taxi', 12.8],
        ['cycle', 8]
      ];
      let angle = -Math.PI / 2;
      for (const [tone, p] of parts) {
        const end = angle + (p * Math.PI) / 50,
          at = (r, a) => cx + r * Math.cos(a) + ',' + (cy + r * Math.sin(a));
        let path = 'M' + at(rOut, angle) + ' A' + rOut + ',' + rOut + ' 0 0 1 ' + at(rOut, end);
        path +=
          rIn > 0
            ? ' L' + at(rIn, end) + ' A' + rIn + ',' + rIn + ' 0 0 0 ' + at(rIn, angle)
            : ' L' + cx + ',' + cy;
        add('path', { d: path + ' Z', fill: 'var(--cf-' + tone + ')' });
        angle = end;
      }
    }
    if (id === 'ring') {
      const inner = value('innerRadius'),
        outer = value('outerRadius'),
        cx = (w * caseValue('center', 'centerX')) / 100;
      const cy = (h * caseValue('center', 'centerY')) / 100,
        base = Math.min(w, h) / 2;
      const rIn = (base * inner) / 100,
        rOut = (base * outer) / 100,
        side = cx > w * 0.52 ? -1 : 1,
        tx = w * (side > 0 ? 0.72 : 0.28);
      donut(cx, cy, rIn, rOut);
      dot(cx, cy, 2, muted);
      function guide(r, sign, y, label) {
        const x = cx + side * r * 0.78,
          py = cy + sign * r * 0.625;
        add('polyline', {
          points: x + ',' + py + ' ' + (tx - side * 12) + ',' + y + ' ' + (tx - side * 5) + ',' + y,
          fill: 'none',
          stroke: muted,
          'stroke-width': 1
        });
        dot(x, py, 2, ink);
        word(tx, y + 4, label, side > 0 ? 'start' : 'end');
      }
      const labelY = Math.max(31, Math.min(h - 31, cy));
      guide(rOut, -1, labelY - 19, '外 ' + fmt(outer) + '%');
      guide(rIn, 1, labelY + 19, '内 ' + fmt(inner) + '%');
      name = '环带厚度';
      reading = '最大可用半径的 ' + fmt(outer - inner) + '%';
    } else if (id === 'zoom' || id === 'axis') {
      const a = value(d.keys[0]),
        b = value(d.keys[1]),
        l = 16,
        r = w - 16,
        y = h * 0.58;
      const px = (t) => l + (r - l) * t;
      const slot = id === 'zoom';
      if (slot) {
        const depths = [0.28, 0.52, 0.43, 0.61, 0.46, 0.53, 0.73, 0.55, 0.64, 0.8, 0.67, 0.93],
          step = (r - l) / 12;
        depths.forEach((n, i) =>
          rect(l + i * step + 1, y - 48 * n, Math.max(2, step - 3), 48 * n, line, { rx: 1 })
        );
        rect(l, y, r - l, 5, line, { rx: 2 });
        rect(px(a / 100), y, Math.max(0, px(b / 100) - px(a / 100)), 5, teal);
        for (const p of [a, b]) {
          rule(px(p / 100), y - 55, px(p / 100), y + 6, teal);
          dot(px(p / 100), y + 2, 3, teal);
        }
        word(l, y + 25, '1 月');
        word(r, y + 25, '12 月', 'end');
        name = '可见窗口';
        reading = fmt(a) + '% 至 ' + fmt(b) + '%';
      } else {
        const v = 59,
          t = (v - a) / (b - a);
        rule(l, y, r, y, muted);
        for (let i = 0; i < 5; i++) rule(px(i / 4), y - 4, px(i / 4), y + 4, muted);
        word(l, y + 24, fmt(a));
        word(r, y + 24, fmt(b), 'end');
        if (t >= 0 && t <= 1) {
          dot(px(t), y, 4, teal);
          rule(px(t), y - 5, px(t), y - 20, teal);
        }
        const x = Math.max(l + 31, Math.min(r - 31, px(Math.max(0, Math.min(1, t)))));
        word(x, y - 27, '三月 59 件', 'middle', ink);
        name = '三月订单';
        reading = t < 0 ? '59 件 · 低于下限' : t > 1 ? '59 件 · 高于上限' : '59 件 · 在范围内';
      }
    } else if (id === 'width' || id === 'constraint') {
      const raw = id === 'width' ? value('width') : '60%',
        l = 6,
        total = w - 12,
        y = 29,
        ht = 67;
      const probe = make('div');
      probe.style.cssText =
        'height:0;overflow:hidden;visibility:hidden;position:absolute;left:0;pointer-events:none';
      probe.style.width = total + 'px';
      const measure = make('div');
      measure.style.width = raw;
      if (id === 'constraint') {
        measure.style.minWidth = value('minWidth');
        measure.style.maxWidth = value('maxWidth');
      }
      probe.append(measure);
      stage.append(probe);
      const used = measure.getBoundingClientRect().width;
      probe.remove();
      rule(l, 17, l + total, 17, muted);
      rule(l, 13, l, 21, muted);
      rule(l + total, 13, l + total, 21, muted);
      rect(l, y, total, ht, 'var(--cf-track)', { rx: 3, stroke: line });
      const visible = Math.min(total, used);
      if (visible > 0) {
        rect(l, y, visible, ht, wash, { rx: 3, stroke: teal });
        if (visible > 85) {
          word(l + 9, y + 24, '路网流量', 'start', teal);
          word(l + 9, y + 48, '今日 / 昨日');
        }
      } else rule(l, y, l, y + ht, teal);
      word(l, y + ht + 21, '父容器 ' + fmt(total) + ' px');
      if (used > total) word(l + total, y + ht + 21, '超出容器', 'end', teal);
      name = '卡片实际宽度';
      reading = fmt(used) + ' px';
    } else if (id === 'bar') {
      const raw = value('barWidth'),
        bw = 150,
        used = typeof raw === 'number' ? raw : (parseFloat(raw) * bw) / 100;
      const scale = Math.min(1, (w - 14) / bw),
        mid = w / 2,
        band = bw * scale,
        base = h - 31;
      rect(mid - band / 2, 19, band, base - 19, 'var(--cf-track)', { rx: 3 });
      const displayed = Math.min(w, used * scale);
      rect(mid - displayed / 2, base - 59, displayed, 59, 'var(--cf-rail)', { rx: 2 });
      rule(8, base, w - 8, base, muted);
      word(mid, 14, '类目槽 150 px', 'middle');
      word(mid, base + 21, '三月', 'middle');
      name = '柱体宽度';
      reading = fmt(used) + ' px';
    } else if (id === 'smooth') {
      const raw = value('smooth'),
        a = raw === true ? 0.5 : raw === false ? 0 : raw,
        l = 10,
        r = w - 12,
        base = h - 23;
      const data = [0.23, 0.66, 0.41, 0.76, 0.54, 0.89];
      const p = data.map((v, i) => [l + (i * (r - l)) / (data.length - 1), base - v * (h - 42)]);
      for (const fr of [0.25, 0.55, 0.85]) rule(l, base - fr * (h - 42), r, base - fr * (h - 42));
      let path = 'M' + p[0].join(' ');
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1],
          [x1, y1] = p[i],
          dx = (x1 - x0) * a;
        path += ' C' + (x0 + dx) + ' ' + y0 + ' ' + (x1 - dx) + ' ' + y1 + ' ' + x1 + ' ' + y1;
      }
      add('path', { d: path, fill: 'none', stroke: teal, 'stroke-width': 2.5 });
      p.forEach(([x, y]) => dot(x, y, 2.5, teal));
      word(l, base + 17, '08:00');
      word(r, base + 17, '18:00', 'end');
      name = '当前字段';
      reading = JSON.stringify(raw) + ' · ' + (typeof raw === 'boolean' ? '布尔值' : '数值');
    } else if (id === 'center' || id === 'align') {
      const l = 4,
        t = 3,
        pw = w - 8,
        ph = h - 7;
      rect(l, t, pw, ph, 'var(--cf-track)', { rx: 3 });
      rule(l + pw / 2, t, l + pw / 2, t + ph, line, '3 4');
      rule(l, t + ph / 2, l + pw, t + ph / 2, line, '3 4');
      if (id === 'center') {
        const x = value('centerX'),
          y = value('centerY'),
          cx = l + (pw * x) / 100,
          cy = t + (ph * y) / 100;
        const base = Math.min(pw, ph) / 2;
        const defs = svgNode('defs', {}),
          clip = svgNode('clipPath', { id: 'cf-plot-clip' });
        clip.append(svgNode('rect', { x: l, y: t, width: pw, height: ph }));
        defs.append(clip);
        svg.append(defs);
        const start = svg.children.length;
        donut(
          cx,
          cy,
          (base * caseValue('ring', 'innerRadius')) / 100,
          (base * caseValue('ring', 'outerRadius')) / 100
        );
        for (const el of Array.from(svg.children).slice(start))
          el.setAttribute('clip-path', 'url(#cf-plot-clip)');
        rule(l, cy, l + pw, cy, teal, '3 4');
        rule(cx, t, cx, t + ph, teal, '3 4');
        dot(cx, cy, 3, teal);
        name = '绘图区圆心';
        reading = 'X ' + fmt(x) + '% · Y ' + fmt(y) + '%';
      } else {
        const hPos = value('horizontal'),
          vPos = value('vertical');
        for (const [vals, tone] of [
          [[0.34, 0.53, 0.42, 0.66, 0.74, 0.68], 'rail'],
          [[0.43, 0.36, 0.5, 0.57, 0.46, 0.61], 'bus']
        ]) {
          const points = vals.map(
            (v, i) => l + 10 + ((pw - 20) * i) / (vals.length - 1) + ',' + (t + ph - 8 - (ph - 24) * v)
          );
          add('polyline', {
            points: points.join(' '),
            fill: 'none',
            stroke: 'var(--cf-' + tone + ')',
            'stroke-width': 2
          });
        }
        const width = 101,
          height = 25;
        const x = l + (hPos === 'left' ? 5 : hPos === 'center' ? (pw - width) / 2 : pw - width - 5);
        const y = t + (vPos === 'top' ? 5 : vPos === 'middle' ? (ph - height) / 2 : ph - height - 5);
        rect(x, y, width, height, 'var(--cf-paper)', { stroke: teal, rx: 4 });
        dot(x + 11, y + 12, 3, 'var(--cf-rail)');
        word(x + 19, y + 16, '今日');
        dot(x + 58, y + 12, 3, 'var(--cf-bus)');
        word(x + 66, y + 16, '昨日');
        name = '图例锚点';
        reading =
          { left: '左', center: '中', right: '右' }[hPos] +
          ' / ' +
          { top: '上', middle: '中', bottom: '下' }[vPos];
      }
    } else {
      const x = value('x'),
        y = value('y'),
        scale = Math.min((w - 18) / 1920, (h - 12) / 1080),
        sw = 1920 * scale,
        sh = 1080 * scale;
      const l = (w - sw) / 2,
        t = (h - sh) / 2;
      rect(l, t, sw, sh, 'var(--cf-track)', { stroke: line, rx: 3 });
      const defs = svgNode('defs', {}),
        clip = svgNode('clipPath', { id: 'cf-canvas-clip' });
      clip.append(svgNode('rect', { x: l, y: t, width: sw, height: sh }));
      defs.append(clip);
      svg.append(defs);
      for (const k of [1, 2, 3]) {
        rule(l + (sw * k) / 4, t, l + (sw * k) / 4, t + sh, line);
        rule(l, t + (sh * k) / 4, l + sw, t + (sh * k) / 4, line);
      }
      const xx = l + x * scale,
        yy = t + y * scale;
      rect(xx, yy, 462 * scale, 302 * scale, wash, {
        stroke: teal,
        'stroke-width': 1.5,
        'clip-path': 'url(#cf-canvas-clip)'
      });
      add('circle', { cx: xx, cy: yy, r: 3, fill: teal, 'clip-path': 'url(#cf-canvas-clip)' });
      name = '舞台位置';
      reading = 'X ' + fmt(x) + ' px · Y ' + fmt(y) + ' px';
    }
    stage.replaceChildren(svg);
    stage.setAttribute('aria-label', d.subject + '，' + name + '，' + reading);
    $('read-label').textContent = name;
    $('read').textContent = reading;
  }
  new ResizeObserver(draw).observe($('stage'));
  return draw;
}
