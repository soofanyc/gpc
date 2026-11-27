import { channels, readColor, toHex, withAlpha } from './value.js';

export const copyStops = stops => stops.map(({offset, color}) => ({offset, color}));
export const sameStops = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
  a.every((stop, i) => stop.offset === b[i]?.offset && stop.color === b[i]?.color);
export const visibleColor = stop => stop.displayColor ?? stop.color;
export const ordered = stops => [...stops].sort((a, b) => a.offset - b.offset);

export function pointerOffset(event, rail) {
  const box = rail.getBoundingClientRect();
  if (!(box.width > 0)) return 0;
  return Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
}

// Sample the visible ramp in premultiplied sRGB. The existing fill control authors straight RGB midpoints.
export function interpolatedColor(a, b, t, context, {premultiply = true} = {}) {
  const start = readColor(visibleColor(a), 'css', context);
  const end = readColor(visibleColor(b), 'css', context);
  if (!start || !end) return visibleColor(a);
  const left = (1 - t) * start.alpha, right = t * end.alpha;
  const alpha = left + right;
  const fraction = premultiply && alpha ? right / alpha : t;
  const rgb = channels(end.hex);
  const hex = toHex(channels(start.hex).map((v, i) => v + (rgb[i] - v) * fraction));
  return withAlpha({hex, value:hex}, alpha);
}
