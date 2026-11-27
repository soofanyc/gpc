import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';
import { insetStyles } from './insets-style.js';

const sides = ['top', 'left', 'right', 'bottom'];
const names = { top: '上', left: '左', right: '右', bottom: '下' };
const opposite = { top: 'bottom', left: 'right', right: 'left', bottom: 'top' };
const horizontal = side => side === 'left' || side === 'right';
const direction = side => side === 'left' || side === 'top' ? 1 : -1;
const display = number => String(Number(number.toFixed(2)));
const insetPad = 8;
const reserved = side => 2 * insetPad + (horizontal(side) ? 64 : 48);

/** Four pixel insets for one rectangle. The host owns its dimensions, effective values and saved overrides. */
class InsetsControl extends PanelControl {
  static styles = [PanelControl.styles, insetStyles];
  static properties = { selected: { state: true }, linked: { state: true }, draft: { state: true }, error: { state: true } };
  selected = 'left';
  linked = false;

  configChanged(old, next) {
    const changed = old.scope !== next.scope || next.disabled || old.width !== next.width || old.height !== next.height ||
      !old.value || !next.value || sides.some(side => old.value[side] !== next.value[side]);
    if (changed) this.cancelDraft(old);
  }
  /** Cancel both typed insets and an active drag, releasing its original preview. */
  cancelDraft(owner = this.config) {
    this.draft = this.error = undefined;
    this.end(false, undefined, owner);
  }
  limit(side, base, linked) {
    const { width, height, minContentSize } = this.config;
    const freeWidth = width - Math.max(1, minContentSize?.width ?? 1);
    const freeHeight = height - Math.max(1, minContentSize?.height ?? 1);
    const available = linked ? Math.min(freeWidth, freeHeight) / 2
      : (horizontal(side) ? freeWidth : freeHeight) - base[opposite[side]];
    return Math.max(0, available);
  }
  patch(side, value) {
    return this.linked ? { left: value, right: value, top: value, bottom: value } : { [side]: value };
  }
  begin(event, side) {
    if (this.gesture || !event.isPrimary || event.button !== 0) return;
    const handle = event.currentTarget;
    handle.focus({ preventScroll: true });
    event.preventDefault();
    const track = this.renderRoot.querySelector('.track');
    const axis = horizontal(side) ? 'width' : 'height';
    const span = horizontal(side) ? track.clientWidth : track.clientHeight;
    const rectSpan = track.getBoundingClientRect()[axis];
    if (!(span > 0 && rectSpan > 0 && this.config[axis] > 0)) return;
    const scale = Math.max(1, span - reserved(side)) / this.config[axis] * rectSpan / span;
    this.selected = side;
    this.error = this.draft = undefined;
    this.gesture = { side, handle, id: event.pointerId, base: this.config.value, scale,
      origin: horizontal(side) ? event.clientX : event.clientY };
    handle.setPointerCapture(event.pointerId);
    this.requestUpdate();
  }
  move(event) {
    const g = this.gesture;
    if (!g || event.pointerId !== g.id) return;
    g.position = horizontal(g.side) ? event.clientX : event.clientY;
    g.frame ??= requestAnimationFrame(() => { g.frame = undefined; this.previewPosition(g); });
  }
  previewPosition(g) {
    const distance = g.position - g.origin;
    if (!g.patch && Math.abs(distance) < 2) return;
    const initial = g.base[g.side];
    const pixels = Math.round(distance * direction(g.side) / g.scale);
    const next = Math.max(0, Math.min(this.limit(g.side, g.base, this.linked), initial + pixels));
    if (next === (g.patch?.[g.side] ?? initial)) return;
    if (next === initial) {
      g.patch = undefined;
      this.config.onPreview?.();
    } else {
      g.patch = this.patch(g.side, next);
      this.config.onPreview?.(g.patch, g.base);
    }
    this.requestUpdate();
  }
  end(commit, event, owner = this.config) {
    const g = this.gesture;
    if (!g || (event && event.pointerId !== g.id)) return;
    if (g.frame != null) {
      cancelAnimationFrame(g.frame);
      if (commit) this.previewPosition(g);
    }
    this.gesture = undefined;
    if (g.handle.hasPointerCapture(g.id)) g.handle.releasePointerCapture(g.id);
    if (g.patch) {
      if (commit) owner.onChange?.(g.patch, g.base);
      owner.onPreview?.();
    }
    this.requestUpdate();
  }
  disconnectedCallback() {
    this.end(false);
    super.disconnectedCallback();
  }
  key(event, side) {
    if (event.key === 'Escape' && this.gesture) {
      event.preventDefault();
      event.stopPropagation();
      this.end(false);
      return;
    }
    if (this.gesture) return;
    const keys = horizontal(side) ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    if (!keys.includes(event.key) && !['Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const base = this.config.value, max = this.limit(side, base, this.linked);
    const step = (event.shiftKey ? 10 : 1) * direction(side) * (event.key === keys[0] ? -1 : 1);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? max : Math.max(0, Math.min(max, base[side] + step));
    const patch = this.patch(side, next);
    if (Object.keys(patch).some(key => base[key] !== next)) this.config.onChange?.(patch, base);
  }
  accept(side) {
    if (this.draft?.side !== side) return;
    const base = this.config.value, max = this.limit(side, base, this.linked);
    const next = this.draft.raw.trim() === '' ? NaN : Number(this.draft.raw);
    if (!Number.isFinite(next) || next < 0 || next > max) {
      this.error = '请输入 0 至 ' + max + ' 之间的像素值。';
      return;
    }
    this.draft = this.error = undefined;
    const patch = this.patch(side, next);
    if (Object.keys(patch).some(key => base[key] !== next)) this.config.onChange?.(patch, base);
  }
  number(side, value) {
    const label = names[side] + '留白（px）';
    const editing = this.draft?.side === side;
    return html`<label class="edge ${side}" data-active=${this.selected === side}>
      ${names[side]}<input aria-label=${label} type="number" min="0" step="any" inputmode="decimal"
        .value=${live(editing ? this.draft.raw : String(value))} ?disabled=${this.config.disabled}
        aria-invalid=${Boolean(editing && this.error)} aria-describedby=${editing && this.error ? 'error' : nothing}
        @focus=${() => { this.selected = side; }}
        @input=${event => { this.error = undefined; this.draft = { side, raw: event.target.value }; }}
        @change=${() => this.accept(side)}
        @blur=${() => this.accept(side)}
        @keydown=${event => {
          if (event.key === 'Enter') { event.preventDefault(); this.accept(side); }
          if (event.key === 'Escape' && !event.isComposing && this.draft?.side === side) {
            event.preventDefault();
            event.stopPropagation();
            this.draft = this.error = undefined;
          }
        }}></label>`;
  }
  grip(side, values) {
    const value = values[side];
    return html`<button type="button" class="grip ${side}" role="slider" aria-label=${names[side] + '留白拖柄'}
      aria-orientation=${horizontal(side) ? 'horizontal' : 'vertical'} aria-describedby="help"
      aria-valuemin="0" aria-valuemax=${Math.max(value, this.limit(side, values, this.linked))}
      aria-valuenow=${value} aria-valuetext=${display(value) + ' 像素'} ?disabled=${this.config.disabled}
      data-active=${this.selected === side} @focus=${() => { this.selected = side; }}
      @pointerdown=${event => this.begin(event, side)} @pointermove=${this.move}
      @pointerup=${event => this.end(true, event)} @pointercancel=${event => this.end(false, event)}
      @lostpointercapture=${event => this.end(false, event)} @keydown=${event => this.key(event, side)}>
      <span aria-hidden="true"></span></button>`;
  }
  render() {
    const { value, width, height, resettable = [], label = '四周留白' } = this.config;
    if (!value || !(width > 0 && height > 0)) return nothing;
    const g = this.gesture;
    const values = g ? { ...g.base, ...g.patch } : value;
    const offsets = sides.map(side => {
      // Keep grips reachable for very small or previously saved, oversized rectangles.
      const span = Math.max(horizontal(side) ? width : height, values[side] + values[opposite[side]], 1);
      const ratio = values[side] / span;
      return side + ':calc(' + ratio * 100 + '% + ' + (insetPad - ratio * reserved(side)) + 'px)';
    }).join(';');
    return html`<div role="group" aria-label=${label}>
      <div class="heading"><span>${g?.patch ? '松手保存' : this.config.modeLabel ?? ''}</span><span>像素 px</span></div>
      <div class="diagram">
        ${sides.map(side => this.number(side, values[side]))}
        <div class="track"><div class="core" style=${offsets}>
          <strong>${this.config.areaLabel ?? '绘图区'}</strong>
          <small>${g ? names[g.side] + ' ' + display(values[g.side]) + ' px' : '拖动四边短柄'}</small>
          ${sides.map(side => this.grip(side, values))}
        </div></div>
      </div>
      <p class="sr" id="help">向内拖动增加留白。方向键移动 1 像素，按住 Shift 移动 10 像素。Esc 撤销拖动。</p>
      ${this.error ? html`<p id="error" role="alert" class="error">${this.error}</p>` : nothing}
      <div class="actions">
        <label class="link"><input type="checkbox" .checked=${this.linked} ?disabled=${Boolean(g) || this.config.disabled}
          @change=${event => { this.linked = event.target.checked; }}>四边联动</label>
        <button class="reset" type="button" ?disabled=${Boolean(g) || this.config.disabled || !resettable.includes(this.selected)}
          @mousedown=${event => event.preventDefault()}
          @click=${() => { this.draft = this.error = undefined; this.config.onReset?.(this.selected); }}>还原${names[this.selected]}边</button>
      </div></div>`;
  }
}
register('gpc-insets', InsetsControl);
