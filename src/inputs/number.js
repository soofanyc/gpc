import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { register } from '../shared.js';
import { InputField } from './field.js';

class NumberField extends InputField {
  static properties = { error: { state: true } };
  static styles = [
    InputField.styles,
    css`
      .box {
        display: flex;
        align-items: center;
        min-width: 0;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
      }
      .box:focus-within {
        outline: 2px solid var(--pc-accent);
        outline-offset: 1px;
      }
      .box.invalid {
        border-color: var(--pc-error);
      }
      .box input {
        flex: 1 1 0;
        width: 0;
        min-width: 0;
        padding: 4px 5px;
        border: 0;
        outline: 0;
        appearance: textfield;
        font-variant-numeric: tabular-nums;
      }
      .box input::-webkit-inner-spin-button,
      .box input::-webkit-outer-spin-button {
        -webkit-appearance: none;
      }
      .box button {
        align-self: stretch;
        flex: none;
        min-width: 22px;
        padding: 2px 5px;
        border: 0;
        background: var(--pc-soft);
        color: var(--pc-muted);
      }
      .box button:first-child {
        border-radius: 5px 0 0 5px;
        border-right: 1px solid var(--pc-line);
      }
      .box button:last-child {
        border-radius: 0 5px 5px 0;
        border-left: 1px solid var(--pc-line);
      }
      .unit {
        padding-inline-end: 5px;
      }
      @media (pointer: coarse) {
        .box button {
          min-width: 40px;
          min-height: 44px;
        }
      }
    `
  ];
  draft = null;
  constructor() {
    super();
    this.error = '';
  }
  willUpdate(changes) {
    const previous = changes.get('config');
    if (previous && previous.value !== this.config.value) this.discard();
  }
  discard() {
    this.draft = null;
    this.error = '';
  }
  apply(value, reset = false) {
    const { validate, onChange, onReset } = this.config;
    this.error = validate?.(value) || '';
    if (this.error) return false;
    this.discard();
    if (reset && onReset) onReset();
    else if (value !== this.config.value) onChange?.(value);
    this.requestUpdate();
    return true;
  }
  commit(input) {
    if (!this.isConnected || this.config.disabled || this.draft == null) return true;
    if (!input.validity.valid) {
      this.error = '请输入范围和步长允许的数值。';
      return false;
    }
    return this.apply(input.value === '' ? undefined : input.valueAsNumber, input.value === '');
  }
  stepBy(direction) {
    const input = this.renderRoot.querySelector('input');
    const { min, max, step, value } = this.config;
    if (this.draft != null && !input.validity.valid) {
      this.commit(input);
      return;
    }
    const current = this.draft != null && input.value !== '' ? input.valueAsNumber : value;
    const amount = Number.isFinite(step) && step > 0 ? step : 1;
    const next = Number(((current ?? Math.max(min ?? 0, 0)) + direction * amount).toPrecision(15));
    this.apply(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next)));
  }
  render() {
    const { label = '', value, min, max, step, unit, hint, disabled, onReset } = this.config;
    const displayed = this.draft ?? (Number.isFinite(value) ? String(value) : '');
    return html`<div class="field">
      ${this.caption('数字输入', onReset && (() => this.apply(undefined, true)))}
      <div class=${'box' + (this.error ? ' invalid' : '')}>
        <button
          type="button"
          aria-label=${'减小' + label}
          ?disabled=${disabled || (min != null && value <= min)}
          @mousedown=${(e) => e.preventDefault()}
          @click=${() => this.stepBy(-1)}
        >
          −
        </button>
        <input
          id="input"
          type="number"
          inputmode="decimal"
          aria-label=${label}
          placeholder="自动"
          min=${min ?? nothing}
          max=${max ?? nothing}
          step=${step ?? 'any'}
          ?disabled=${disabled}
          aria-invalid=${Boolean(this.error)}
          aria-describedby="hint error"
          .value=${live(displayed)}
          @input=${(e) => {
            this.draft = e.target.value;
            this.error = '';
            if (this.config.onPreview) {
              const next = this.draft === '' ? undefined : e.target.valueAsNumber;
              const valid = e.target.validity.valid && !this.config.validate?.(next);
              this.config.onPreview(valid ? next : value);
            }
          }}
          @blur=${(e) => this.commit(e.target)}
          @keydown=${(e) => {
            if (e.key === 'Escape') {
              if (this.draft !== null) this.config.onPreview?.(value);
              this.discard();
              this.requestUpdate();
            }
            if (e.key === 'Enter' && this.commit(e.target)) e.target.blur();
          }}
        />
        ${unit ? html`<span class="unit">${unit}</span>` : nothing}
        <button
          type="button"
          aria-label=${'增大' + label}
          ?disabled=${disabled || (max != null && value >= max)}
          @mousedown=${(e) => e.preventDefault()}
          @click=${() => this.stepBy(1)}
        >
          ＋
        </button>
      </div>
      ${hint ? html`<span class="hint" id="hint">${hint}</span>` : nothing}
      ${this.error
        ? html`<gpc-feedback id="error" .config=${{ kind: 'error', text: this.error }}></gpc-feedback>`
        : nothing}
    </div>`;
  }
}
register('gpc-number', NumberField);
