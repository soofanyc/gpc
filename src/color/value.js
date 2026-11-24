const clamp = (n, max) => Math.max(0, Math.min(max, n));
export const toHex = (rgb) =>
  '#' + rgb.map((n) => Math.round(clamp(n, 255)).toString(16).padStart(2, '0')).join('');
export const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Read the actual color at this element. With an explicit paint context, resolve currentColor too. */
export function readColor(text, format, context, resolveCurrentColor = false) {
  if (typeof text !== 'string') return null;
  const value = text.trim();
  if (resolveCurrentColor && format === 'css' && /(?<![\w-])currentcolor(?![\w-])/i.test(value)) {
    const ink = context.ownerDocument.defaultView.getComputedStyle(context).color;
    const parsed = readColor(value.replace(/(?<![\w-])currentcolor(?![\w-])/gi, ink), format, context);
    return parsed && { ...parsed, value };
  }
  const match = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value);
  if (match) {
    const hex = (
      '#' + (match[1].length === 3 ? [...match[1]].map((c) => c + c).join('') : match[1])
    ).toLowerCase();
    return { value: format === 'css' ? value : hex, hex, alpha: 100 };
  }
  if (
    format !== 'css' ||
    !CSS.supports('color', value) ||
    /^(?:inherit|initial|unset|revert(?:-layer)?|currentcolor)$/i.test(value)
  )
    return null;
  // Computed colors can round alpha to 8 bits. Use the literal from a validated CSS color.
  const alphaToken = /^(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)\(/i.test(value) &&
    (value.match(/\/\s*([-+.\de]+%?)\s*\)$/i) ??
     value.match(/^(?:rgba?|hsla?)\([^(),]+,[^(),]+,[^(),]+,\s*([-+.\de]+%?)\s*\)$/i))?.[1];
  const authoredAlpha = alphaToken
    ? clamp(Number((parseFloat(alphaToken) * (alphaToken.endsWith('%') ? 1 : 100)).toPrecision(15)), 100)
    : undefined;
  const document = context.ownerDocument;
  const view = document.defaultView;
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  // An unresolved expression inherits the sentinel; try a second parent color to distinguish it.
  const parent = document.createElement('span');
  parent.append(probe);
  (context.shadowRoot || context).append(parent);
  probe.style.color = value;
  parent.style.color = '#010203';
  const computed = view.getComputedStyle(probe).color;
  parent.style.color = '#040506';
  const valid = computed === view.getComputedStyle(probe).color;
  parent.remove();
  if (!valid) return null;
  const rgb = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/i.exec(computed);
  const srgb = /^color\(srgb\s+([-\d.e+]+)\s+([-\d.e+]+)\s+([-\d.e+]+)(?:\s*\/\s*([\d.]+))?\)$/i.exec(
    computed
  );
  if (rgb || srgb) {
    const m = rgb || srgb;
    return {
      value,
      hex: toHex(m.slice(1, 4).map((v) => Number(v) * (srgb ? 255 : 1))),
      alpha: authoredAlpha ?? Number((Number(m[4] ?? 1) * 100).toPrecision(15))
    };
  }
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.fillStyle = computed;
  ctx.fillRect(0, 0, 1, 1);
  const pixel = ctx.getImageData(0, 0, 1, 1).data;
  return { value, hex: toHex([...pixel].slice(0, 3)), alpha: authoredAlpha ?? (pixel[3] / 255) * 100 };
}

/** Set the opacity of a resolved color to 0–100 percent, retaining a simple CSS variable reference. */
export function withAlpha(parsed, percent) {
  const variable = /^var\(--[\w-]+\)$/.test(parsed.value)
    ? parsed.value
    : /^rgb\(from\s+(var\(--[\w-]+\))\s+r g b\s*\/\s*[\d.]+\)$/i.exec(parsed.value)?.[1];
  if (variable) {
    const relative = `rgb(from ${variable} r g b / ${percent / 100})`;
    if (CSS.supports('color', relative)) return relative;
  }
  return percent === 100 ? parsed.hex : `rgba(${channels(parsed.hex).join(', ')}, ${percent / 100})`;
}
export function hsv(hex) {
  const [r, g, b] = channels(hex).map((n) => n / 255);
  const v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: v ? d / v : 0, v };
}
export function fromHsv({ h, s, v }) {
  return toHex(
    [5, 3, 1].map((k) => {
      const n = (k + h / 60) % 6;
      return 255 * v * (1 - s * Math.max(0, Math.min(n, 4 - n, 1)));
    })
  );
}
