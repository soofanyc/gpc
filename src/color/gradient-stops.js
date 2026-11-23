import { html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';
import { readColor, withAlpha, channels, toHex } from './value.js';
import './basic.js';
import './color-input.js';

const ordered = (stops) => [...stops].sort((a, b) => a.offset - b.offset);
const band = (stops) =>
  'linear-gradient(to right,' +
  ordered(stops)
    .map((s) => s.color + ' ' + s.offset * 100 + '%')
    .join(',') +
  ')';

/** Offset is 0–1. Dragging previews the strip; release commits a sorted copy of the stops. */
class GradientStops extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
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
      .pos {
        width: 75px;
      }
    `
  ];
  index = 0;
  drag = null;
  willUpdate(changed) {
    const previous = changed.get('config');
    if (previous && previous.value !== this.config.value) this.drag = null;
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
    const stop = { ...stops[this.index], ...patch };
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
    const left = readColor(a.color, 'css', this),
      right = readColor(b.color, 'css', this);
    let color = a.color;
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
    this.config.onPreview?.(ordered(this.drag.stops));
    this.requestUpdate();
  }
  cancelDrag() {
    if (!this.drag) return;
    const moved = this.drag.moved;
    this.drag = null;
    if (moved) this.config.onPreview?.(this.config.value);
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
    const stop = stops[this.index],
      parsed = readColor(stop.color, 'css', this);
    const hexInput = this.config.format === 'hex' && parsed;
    const stopColor = color => hexInput ? withAlpha({hex:color, value:color}, parsed.alpha) : color;
    const pick = (i) => {
      this.index = i;
      this.requestUpdate();
    };
    return html`<div class="column">
      ${this.heading()}
      <div class="row">
        <button aria-label="添加色标" @click=${() => this.add()}>＋</button>
        <button
          aria-label="删除选中色标"
          ?disabled=${stops.length <= 2}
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
        @pointerup=${(e) => {
          if (this.drag?.pointer !== e.pointerId) return;
          const drag = this.drag;
          this.drag = null;
          if (drag.moved) this.submit(drag.stops, drag.stops[this.index]);
        }}
      >
        <div class="band checker"><i style=${'background:' + band(stops)}></i></div>
        ${stops.map(
          (s, i) =>
            html`<button
              class="handle"
              aria-label=${`色标 ${i + 1}，${Math.round(s.offset * 100)}%`}
              aria-pressed=${i === this.index}
              style=${'left:' + s.offset * 100 + '%'}
              @pointerdown=${(e) => {
                if (e.button !== 0) return;
                pick(i);
                const rail = e.currentTarget.parentElement;
                rail.setPointerCapture(e.pointerId);
                this.drag = { pointer: e.pointerId, stops: [...stops], moved: false };
              }}
              @click=${() => pick(i)}
              @keydown=${(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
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
              <span style=${'background:' + s.color}></span>
            </button>`
        )}
      </div>
      ${keyed(
        this.index,
        html`<gpc-color
          .config=${{
            label: '所选色标',
            value: hexInput ? parsed.hex : stop.color,
            format: hexInput ? 'hex' : 'css',
            onChange: (color) => this.change({ color: stopColor(color) }),
            onPreview: this.config.onPreview ? (color) => this.change({ color: stopColor(color) }, true) : undefined
          }}
        ></gpc-color>`
      )}
      <label class="row"
        >位置
        <input
          class="pos"
          type="number"
          required
          aria-label="色标位置"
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
      >
      ${parsed
        ? html`<gpc-opacity
            .config=${{
              label: '色标不透明度',
              value: parsed.alpha,
              onChange: (n) => this.change({ color: withAlpha(parsed, n) }),
              onPreview: this.config.onPreview
                ? (n) => this.change({ color: withAlpha(parsed, n) }, true)
                : undefined
            }}
          ></gpc-opacity>`
        : nothing}
    </div>`;
  }
}
register('gpc-gradient-stops', GradientStops);
