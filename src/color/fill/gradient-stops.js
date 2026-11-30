import { html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../../shared.js';
import { readColor, withAlpha } from '../shared/value.js';
import { interpolatedColor, ordered, pointerOffset, visibleColor } from '../shared/stops.js';
import { icon } from '../shared/icons.js';
import '../basic/basic.js';
import '../basic/color-input.js';

const band = (stops) => stops.length === 1 ? visibleColor(stops[0]) :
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
      .stops-card {
        border: 1px solid var(--pc-divider);
        border-radius: 8px;
        background: var(--pc-soft);
        overflow: hidden;
      }
      .stops-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 5px 8px 2px;
      }
      .stops-title {
        font-size: 11px;
        font-weight: 500;
        color: var(--pc-muted);
      }
      .stop-tools {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .stop-tools button {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        padding: 0;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--pc-muted);
      }
      .stop-tools button:hover:enabled {
        background: var(--pc-bg);
        color: inherit;
      }
      .stop-tools button.danger:hover:enabled {
        color: var(--pc-error);
      }
      .stop-tools svg {
        width: 14px;
        height: 14px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.7;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .rail {
        position: relative;
        margin: 4px 12px 10px;
        height: 30px;
        touch-action: none;
      }
      .band {
        position: absolute;
        inset: 2px 0 14px;
        border-radius: 999px;
        overflow: hidden;
        box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent);
      }
      .band i {
        display: block;
        height: 100%;
      }
      .handle {
        position: absolute;
        top: 0;
        width: 24px;
        height: 30px;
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
        width: 14px;
        height: 14px;
        border: 2px solid #fff;
        border-radius: 50%;
        box-shadow: 0 1px 3px #0006, 0 0 0 1px #0004;
      }
      .handle[aria-pressed='true'] span {
        box-shadow: 0 0 0 2px var(--pc-soft), 0 0 0 3.5px var(--pc-accent), 0 2px 4px #0004;
      }
      .stop-editor {
        display: grid;
        gap: 7px;
        padding: 8px;
        border-top: 1px solid var(--pc-divider);
        background: var(--pc-bg);
      }
      .stop-fields {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: 6px;
      }
      .position {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        color: var(--pc-muted);
        white-space: nowrap;
      }
      .pos-pill {
        display: flex;
        align-items: center;
        gap: 2px;
        width: 66px;
        height: 30px;
        padding: 0 7px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        color: inherit;
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .pos-pill:hover { background: var(--pc-field-hover); border-color: var(--pc-field-hover-border); }
      .pos-pill:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .pos-pill input.pos {
        width: 100%;
        min-width: 0;
        border: 0;
        padding: 0;
        background: transparent;
        text-align: right;
        font: 12px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
      }
      .pos-pill input.pos:hover:enabled,
      .pos-pill input.pos:focus { outline: none; background: transparent; border: 0; }
      .pos-pill span { flex: none; font-size: 11px; color: var(--pc-muted); }
      @media (pointer: coarse) {
        .stop-tools button { width: 36px; height: 36px; }
        .pos-pill { min-height: 40px; }
        .pos { min-height: 0; font-size: 16px; }
      }
    `
  ];
  index = 0;
  drag = null;
  /** Cancel the active stop edit when the fill closes or changes owner. */
  cancelDraft() {
    this.editingPosition = false;
    this.cancelChildDrafts('gpc-color, gpc-opacity');
    this.cancelDrag();
    this.requestUpdate();
  }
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
    this.config.onChange?.(sorted);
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
    const stops = this.stops;
    if (stops.length === 1) {
      const first = stops[0];
      const added = {...first, offset:first.offset < .5 ? 1 : 0};
      this.submit([first, added], added);
      return;
    }
    const i = Math.min(this.index, stops.length - 2),
      a = stops[i],
      b = stops[i + 1];
    const stop = {offset:(a.offset + b.offset) / 2, color:interpolatedColor(a, b, 0.5, this, {premultiply:false})};
    this.submit([...stops, stop], stop);
  }
  slide(e) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return;
    const offset = Math.round(pointerOffset(e, e.currentTarget) * 100) / 100;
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
    const {onRestoreColor, label} = this.config;
    const stops = this.stops;
    if (!stops.length) return html`<span role="alert">渐变至少需要一个色标。</span>`;
    this.index = Math.min(Math.max(0, this.index), stops.length - 1);
    const { disabled, onPreview } = this.config;
    const stop = stops[this.index],
      color = visibleColor(stop),
      parsed = readColor(color, 'css', this);
    const hexInput = this.config.format === 'hex' && parsed;
    const stopColor = color => hexInput ? withAlpha({hex:color, value:color}, parsed.alpha === 0 ? 100 : parsed.alpha) : color;
    const pick = (i) => {
      this.index = i;
      this.requestUpdate();
    };
    return html`<div class="stops-card" @keydown=${(e) => {
      if (e.key !== 'Escape' || !this.drag) return;
      e.preventDefault();
      e.stopPropagation();
      this.cancelDrag();
    }}>
      <div class="stops-head">
        <span class="stops-title">${label || '色标'} ${this.index + 1} / ${stops.length}</span>
        <div class="stop-tools">
          <button type="button" aria-label="添加色标" title="添加色标" ?disabled=${disabled} @click=${() => this.add()}>${icon('add')}</button>
          <button type="button" class="danger" aria-label="删除选中色标" title="删除选中色标"
            ?disabled=${disabled || stops.length <= (this.config.minStops ?? 2)}
            @click=${() => {
              const next = stops.filter((_, i) => i !== this.index);
              this.submit(next, next[Math.min(this.index, next.length - 1)]);
            }}>${icon('trash')}</button>
        </div>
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
              type="button"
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
      <div class="stop-editor">
        <div class="stop-fields">${keyed(
          this.index,
          html`<gpc-color compact
            .config=${{
              label: '所选色标',
              disabled,
              swatches: this.stops.map(s => s.displayColor || s.color),
              swatchLabel: '渐变用色',
              value: hexInput ? parsed.hex : stop.color,
              previewFill: stop.displayColor || color,
              colorContext: this.config.colorContext,
              format: hexInput ? 'hex' : 'css',
              hideOpacity: Boolean(this.config.opacityLabel),
              onRestore: onRestoreColor && (() => onRestoreColor(this.index, stop.color)),
              onChange: (color) => this.change({ color: stopColor(color) }),
              onPreview: onPreview ? (color) => this.change({ color: stopColor(color) }, true) : undefined
            }}
          ></gpc-color>`
        )}
        <label class="position">位置<span class="pos-pill"><input
            class="pos"
            type="number"
            required
            aria-label="色标位置"
            ?disabled=${disabled}
            min="0"
            max="100"
            step="any"
            .value=${live(String(Number((stop.offset * 100).toFixed(3))))}
            @input=${() => { this.editingPosition = true; }}
            @change=${(e) => {
              if (!this.editingPosition || this.config.disabled) return;
              this.editingPosition = false;
              if (e.target.value !== '' && e.target.reportValidity())
                this.change({ offset: e.target.valueAsNumber / 100 });
              else this.requestUpdate();
            }}
            @keydown=${(e) => {
              if (e.key === 'Enter') e.target.blur();
            }}
          /><span>%</span></span></label></div>
        ${parsed
          ? keyed(this.index, html`<gpc-opacity
              .config=${{
                label: this.config.opacityLabel || '色标不透明度',
                ariaLabel: this.config.opacityLabel ? `色标 ${this.index+1} ${this.config.opacityLabel}` : '色标不透明度',
                hideLabel: true,
                color: parsed.hex,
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
      </div>
    </div>`;
  }
}
register('gpc-gradient-stops', GradientStops);
