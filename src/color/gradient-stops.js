import { html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';
import { readColor, withAlpha, channels, toHex } from './value.js';
import './basic.js';
import './color-input.js';

const visibleColor = (stop) => stop.displayColor ?? stop.color;
const ordered = (stops) => [...stops].sort((a, b) => a.offset - b.offset);
const band = (stops) =>
  'linear-gradient(to right,' +
  ordered(stops)
    .map((s) => visibleColor(s) + ' ' + s.offset * 100 + '%')
    .join(',') +
  ')';

/**
 * Offset is 0–1. Dragging previews the strip; release commits a sorted copy of the stops.
 * A stop can carry displayColor for a CSS color resolved in a different document.
 * onPreview(stops, { dragging: true }) identifies an in-progress pointer drag.
 */
class GradientStops extends PanelControl {
  static properties = { compact: { type: Boolean, reflect: true } };
  static styles = [
    PanelControl.styles,
    css`
      :host([compact]) .column { grid-template-columns:minmax(0,1fr) auto; }
      :host([compact]) .column > * { grid-column:1/-1; }
      :host([compact]) .column > .heading { grid-column:1; grid-row:1; }
      :host([compact]) .stop-tools { grid-column:2; grid-row:1; gap:4px; }
      :host([compact]) .stop-tools button { width:25px; height:24px; padding:0; }
      .rail {
        position: relative;
        margin: 2px 13px 6px;
        height: 37px;
        touch-action: none;
      }
      .band {
        position: absolute;
        inset: 3px 0 11px;
        border-radius: 5px;
        overflow: hidden;
      }
      .band i {
        display: block;
        height: 100%;
      }
      .handle {
        position: absolute;
        width: 25px;
        height: 34px;
        padding: 0;
        transform: translateX(-50%);
        border: 0;
        background: transparent;
        cursor: ew-resize;
        touch-action: none;
      }
      .handle:hover:enabled,
      .handle[aria-pressed='true'] {
        background: transparent;
      }
      .handle span {
        position: absolute;
        bottom: 0;
        left: 5px;
        width: 15px;
        height: 16px;
        border: 2px solid var(--pc-bg);
        border-radius: 4px;
        box-shadow: 0 0 0 1px var(--pc-muted);
      }
      .handle[aria-pressed='true'] span {
        box-shadow: 0 0 0 2px var(--pc-accent);
      }
      .stop-fields { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:start; gap:8px; }
      .position { align-self:start; min-height:30px; white-space:nowrap; }
      .pos { width:8ch; }
    `
  ];
  index = 0;
  drag = null;
  willUpdate(changed) {
    const previous = changed.get('config');
    if (!previous || !this.drag) return;
    if (previous.value !== this.config.value) this.drag = null;
    else if (this.config.disabled) this.cancelDrag();
  }
  get stops() {
    return this.drag?.stops || this.config.value || [];
  }
  submit(stops, selected) {
    const sorted = ordered(stops);
    this.index = sorted.indexOf(selected);
    this.drag = null;
    this.config.onChange(sorted);
    this.requestUpdate();
  }
  change(patch, preview = false) {
    const stops = [...this.stops];
    const previous = stops[this.index];
    if (patch.color !== undefined && patch.color === previous.color) {
      if (preview) this.config.onPreview?.(this.config.value);
      return;
    }
    const stop = { ...previous, ...patch };
    if (patch.color !== undefined) delete stop.displayColor;
    stops[this.index] = stop;
    if (preview) {
      this.config.onPreview?.(ordered(stops));
      return;
    }
    this.submit(stops, stop);
  }
  add() {
    const stops = this.stops,
      i = Math.min(this.index, stops.length - 2),
      a = stops[i],
      b = stops[i + 1];
    const left = readColor(visibleColor(a), 'css', this),
      right = readColor(visibleColor(b), 'css', this);
    let color = visibleColor(a);
    if (left && right) {
      const end = channels(right.hex),
        hex = toHex(channels(left.hex).map((v, k) => (v + end[k]) / 2));
      color = withAlpha({ value: hex, hex }, (left.alpha + right.alpha) / 2);
    }
    const stop = { offset: (a.offset + b.offset) / 2, color };
    this.submit([...stops, stop], stop);
  }
  slide(e) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return;
    const r = e.currentTarget.getBoundingClientRect();
    const offset = Math.max(0, Math.min(1, Math.round(((e.clientX - r.left) / r.width) * 100) / 100));
    this.drag.stops[this.index] = { ...this.drag.stops[this.index], offset };
    this.drag.moved = true;
    this.config.onPreview?.(ordered(this.drag.stops), { dragging: true });
    this.requestUpdate();
  }
  cancelDrag() {
    if (!this.drag) return;
    this.drag = null;
    this.config.onPreview?.(this.config.value);
    this.requestUpdate();
  }
  disconnectedCallback() {
    this.drag = null;
    super.disconnectedCallback();
  }
  render() {
    const stops = this.stops;
    if (stops.length < 2) return html`<span role="alert">渐变至少需要两个色标。</span>`;
    this.index = Math.min(Math.max(0, this.index), stops.length - 1);
    const { disabled, onPreview } = this.config;
    const stop = stops[this.index],
      color = visibleColor(stop),
      parsed = readColor(color, 'css', this);
    const hexInput = this.config.format === 'hex' && parsed;
    const stopColor = color => hexInput ? withAlpha({hex:color, value:color}, parsed.alpha) : color;
    const pick = (i) => {
      this.index = i;
      this.requestUpdate();
    };
    return html`<div class="column" @keydown=${(e) => {
      if (e.key !== 'Escape' || !this.drag) return;
      e.preventDefault();
      e.stopPropagation();
      this.cancelDrag();
    }}>
      ${this.heading()}
      <div class="row stop-tools">
        <button aria-label="添加色标" ?disabled=${disabled} @click=${() => this.add()}>＋</button>
        <button
          aria-label="删除选中色标"
          ?disabled=${disabled || stops.length <= 2}
          @click=${() => {
            const next = stops.filter((_, i) => i !== this.index);
            this.submit(next, next[Math.min(this.index, next.length - 1)]);
          }}
        >
          −
        </button>
      </div>
      <div
        class="rail"
        @pointermove=${this.slide}
        @pointercancel=${this.cancelDrag}
        @lostpointercapture=${this.cancelDrag}
        @pointerup=${(e) => {
          if (this.drag?.pointer !== e.pointerId) return;
          const drag = this.drag;
          if (drag.moved) this.submit(drag.stops, drag.stops[this.index]);
          else this.cancelDrag();
        }}
      >
        <div class="band checker"><i style=${'background:' + band(stops)}></i></div>
        ${stops.map(
          (s, i) =>
            html`<button
              class="handle"
              ?disabled=${disabled}
              aria-label=${`色标 ${i + 1}，${Math.round(s.offset * 100)}%`}
              aria-pressed=${i === this.index}
              style=${'left:' + s.offset * 100 + '%'}
              @pointerdown=${(e) => {
                if (e.button !== 0 || disabled || this.drag) return;
                pick(i);
                e.currentTarget.focus({ preventScroll: true });
                const rail = e.currentTarget.parentElement;
                rail.setPointerCapture(e.pointerId);
                this.drag = { pointer: e.pointerId, stops: [...stops], moved: false };
                onPreview?.(stops, { dragging: true });
              }}
              @click=${() => pick(i)}
              @keydown=${(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                e.stopPropagation();
                pick(i);
                const step = e.shiftKey ? 0.1 : 0.01;
                const n =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? 1
                      : s.offset + (e.key === 'ArrowLeft' ? -step : step);
                this.change({ offset: Math.max(0, Math.min(1, Math.round(n * 100) / 100)) });
                this.updateComplete.then(() =>
                  this.renderRoot.querySelector('.handle[aria-pressed=true]')?.focus()
                );
              }}
            >
              <span style=${'background:' + visibleColor(s)}></span>
            </button>`
        )}
      </div>
      <div class="stop-fields">${keyed(
        this.index,
        html`<gpc-color compact
          .config=${{
            label: '所选色标',
            disabled,
            immediate: this.config.immediate,
            value: hexInput ? parsed.hex : stop.color,
            previewFill: stop.displayColor,
            colorContext: this.config.colorContext,
            format: hexInput ? 'hex' : 'css',
            hideOpacity: Boolean(this.config.opacityLabel),
            onChange: (color) => this.change({ color: stopColor(color) }),
            onPreview: onPreview ? (color) => this.change({ color: stopColor(color) }, true) : undefined
          }}
        ></gpc-color>`
      )}
      <label class="row position"
        >位置
        <input
          class="pos"
          type="number"
          required
          aria-label="色标位置"
          ?disabled=${disabled}
          min="0"
          max="100"
          step="any"
          .value=${live(String(Number((stop.offset * 100).toFixed(3))))}
          @change=${(e) => {
            if (e.target.value !== '' && e.target.reportValidity())
              this.change({ offset: e.target.valueAsNumber / 100 });
            else this.requestUpdate();
          }}
          @keydown=${(e) => {
            if (e.key === 'Enter') e.target.blur();
          }}
        />%</label
      ></div>
      ${parsed
        ? keyed(this.index, html`<gpc-opacity ?compact=${this.compact}
            .config=${{
              label: this.config.opacityLabel || '色标不透明度',
              ariaLabel: this.config.opacityLabel && `色标 ${this.index+1} ${this.config.opacityLabel}`,
              value: parsed.alpha,
              disabled,
              onChange: (n) => this.change({ color: withAlpha({ ...parsed, value: stop.color }, n) }),
              onPreview: onPreview ? (n) => {
                if (n === parsed.alpha) onPreview(this.config.value);
                else this.change({ color: withAlpha({ ...parsed, value: stop.color }, n) }, true);
              } : undefined,
              onCancel: onPreview ? () => onPreview(this.config.value) : undefined
            }}
          ></gpc-opacity>`)
        : nothing}
    </div>`;
  }
}
register('gpc-gradient-stops', GradientStops);
