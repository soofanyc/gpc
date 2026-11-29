import { html, css, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../../shared.js';

/** Controlled solid/gradient selection. The host translates the choice to its paint format. */
class FillMode extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .modes {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 3px;
        border-radius: 8px;
        background: var(--pc-soft);
        padding: 3px;
      }
      button {
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--pc-muted);
        padding: 5px 8px;
        font-size: 12px;
        font-weight: 500;
      }
      button:hover:enabled {
        color: inherit;
        background: transparent;
      }
      button[aria-pressed='true'],
      button[aria-pressed='true']:hover:enabled {
        background: var(--pc-bg);
        color: var(--pc-accent);
        box-shadow: 0 1px 2px #00000018;
      }
    `
  ];
  render() {
    const { value, label = '填充方式', onChange, disabled } = this.config;
    return html`<div class="column">
      ${this.heading()}
      <div class="modes" role="group" aria-label=${label}>
        ${[
          ['solid', '纯色'],
          ['gradient', '渐变']
        ].map(
          ([id, title]) =>
            html`<button
              type="button"
              ?disabled=${disabled}
              aria-pressed=${id === value}
              @click=${() => {
                if (value !== id) onChange?.(id);
              }}
            >
              ${title}
            </button>`
        )}
      </div>
    </div>`;
  }
}

const opacityError = '请输入 0–100 的百分比。';

/** Percentage field with optional live number input. onCancel restores the host's preview. */
class Opacity extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .column { gap: 6px; }
      :host([compact]) .column:has(> .heading) {
        grid-template-columns: max-content minmax(0, 1fr);
        align-items: center;
      }
      :host([compact]) .heading { font-size: 12px; }
      :host([compact]) .error { grid-column: 1 / -1; }
      .row { gap: 8px; }
      .track {
        position: relative;
        flex: 1;
        min-width: 48px;
        height: 16px;
        display: flex;
        align-items: center;
      }
      .track::before,
      .track::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 10px;
        transform: translateY(-50%);
        border-radius: 999px;
        pointer-events: none;
      }
      .track::before {
        background: var(--pc-soft);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 14%, transparent);
      }
      .track::after {
        background: linear-gradient(to right, var(--pc-accent) 0%, var(--pc-accent) var(--pct, 100%), transparent var(--pct, 100%));
      }
      .track.tinted::before {
        background: repeating-conic-gradient(#b6c5c0 0 25%, #eff4f2 0 50%) 0 0/8px 8px;
        box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 14%, transparent);
      }
      .track.tinted::after {
        background: linear-gradient(to right, transparent, var(--ink-color, var(--pc-accent)));
      }
      .track input[type='range'] {
        position: relative;
        z-index: 1;
        appearance: none;
        -webkit-appearance: none;
        width: 100%;
        height: 16px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: pointer;
      }
      .track input[type='range']::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--thumb, var(--pc-accent));
        border: 2px solid #fff;
        box-shadow: 0 1px 3px #0006, 0 0 0 1px #0003;
      }
      .track input[type='range']::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--thumb, var(--pc-accent));
        border: 2px solid #fff;
        box-shadow: 0 1px 3px #0006, 0 0 0 1px #0003;
      }
      .track input[type='range']:disabled { cursor: default; }
      .unit-pill {
        flex: none;
        display: flex;
        align-items: center;
        gap: 2px;
        width: 66px;
        height: 28px;
        padding: 0 7px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
      }
      .unit-pill:focus-within { border-color: var(--pc-accent); }
      .unit-pill[data-invalid] { border-color: var(--pc-error); }
      .unit-pill input {
        width: 100%;
        min-width: 0;
        border: 0;
        padding: 0;
        background: transparent;
        text-align: right;
        font: 12px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
      }
      .unit-pill input:focus { outline: none; }
      .unit-pill span {
        flex: none;
        font-size: 11px;
        color: var(--pc-muted);
        user-select: none;
      }
      @media (pointer: coarse) {
        .unit-pill { min-height: 40px; }
        .unit-pill input { min-height: 0; font-size: 16px; }
      }
    `
  ];
  text = null;
  error = '';
  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) this.cancelDraft(undefined, previous);
    else if (previous.value !== next.value) {
      this.text = null;
      this.previewed = false;
      this.report('', previous);
    }
  }
  commit(input) {
    if (this.text === null || this.config.disabled) return;
    if (input.value === '' || !input.validity.valid) {
      if (this.config.onCancel) this.cancelDraft(opacityError);
      else {
        this.error = opacityError;
        this.requestUpdate();
      }
      return;
    }
    const n = input.valueAsNumber;
    this.text = null;
    this.previewed = false;
    this.report('');
    if (n !== this.config.value) this.config.onChange?.(n);
    else this.config.onPreview?.(n);
    this.requestUpdate();
  }
  /** Discard the pending percent and restore the active host preview. */
  cancelDraft(message, owner = this.config) {
    const hadDraft = this.text !== null;
    const previewed = this.previewed;
    const {onCancel, onPreview, value} = owner;
    this.text = null;
    this.previewed = false;
    this.report('', owner);
    if (hadDraft) {
      if (onCancel) onCancel(message);
      else if (previewed) onPreview?.(value);
      this.requestUpdate();
    }
  }
  report(message, owner = this.config) {
    if (message === this.error) return;
    this.error = message;
    owner.onFeedback?.(message);
  }
  render() {
    const { value = 100, label = '不透明度', placeholder = '', disabled, color, onPreview, onCancel } = this.config;
    const inputLabel = this.config.ariaLabel || label;
    const displayed = this.text ?? value ?? '';
    const numeric = Number(displayed);
    const pct = Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 100;
    const trackStyle = color
      ? `--ink-color:${color};--thumb:${color};--pct:${pct}%`
      : `--pct:${pct}%`;
    return html`<div class="column">
      ${this.config.hideLabel ? nothing : this.heading()}
      <div class="row">
        <div class=${color ? 'track tinted' : 'track'} style=${trackStyle}>
          <input
            type="range"
            min="0"
            max="100"
            step="any"
            aria-label=${inputLabel + '滑块'}
            ?disabled=${disabled}
            .value=${live(String(displayed))}
            @input=${(e) => {
              this.text = String(Math.round(e.target.valueAsNumber * 10) / 10);
              e.target.value = this.text;
              this.previewed = Boolean(onPreview);
              onPreview?.(e.target.valueAsNumber);
              this.report('');
              this.requestUpdate();
            }}
            @change=${(e) => this.commit(e.target)}
            @pointercancel=${() => { if (onCancel && this.text !== null) this.cancelDraft(); }}
            @keydown=${(e) => {
              if (e.key === 'Escape' && !e.isComposing && (this.text !== null || this.error)) {
                e.preventDefault();
                e.stopPropagation();
                this.cancelDraft();
              }
            }}
          />
        </div>
        <div class="unit-pill" ?data-invalid=${Boolean(this.error)}>
          <input
            type="number"
            required
            min="0"
            max="100"
            step="any"
            aria-label=${inputLabel}
            placeholder=${placeholder}
            ?disabled=${disabled}
            .value=${live(String(displayed))}
            aria-invalid=${Boolean(this.error)}
            aria-description=${this.config.onFeedback && this.error ? this.error : nothing}
            aria-describedby=${!this.config.onFeedback && this.error ? 'opacity-error' : nothing}
            @input=${(e) => {
              this.text = e.target.value;
              if (!onCancel) return;
              const valid = e.target.validity.valid;
              this.previewed = Boolean(onPreview);
              onPreview?.(valid ? e.target.valueAsNumber : value);
              this.report(valid ? '' : opacityError);
              this.requestUpdate();
            }}
            @change=${(e) => this.commit(e.target)}
            @blur=${(e) => { if (onCancel && this.text !== null) this.commit(e.target); }}
            @keydown=${(e) => {
              if (e.key === 'Enter') e.target.blur();
              if (e.key === 'Escape' && !e.isComposing && (this.text !== null || this.error)) {
                e.preventDefault();
                e.stopPropagation();
                this.cancelDraft();
              }
            }}
          /><span>%</span>
        </div>
      </div>
      ${this.error && !this.config.onFeedback ? html`<small id="opacity-error" role="alert" class="error">${this.error}</small>` : nothing}
    </div>`;
  }
}
register('gpc-fill-mode', FillMode);
register('gpc-opacity', Opacity);
