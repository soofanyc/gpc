import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { register } from '../shared.js';
import { DraftField } from './field.js';

class NumberField extends DraftField {
  static styles = [
    DraftField.styles,
    css`
      .box {
        display: flex;
        align-items: center;
        min-width: 0;
        min-height: 30px;
        border: 1px solid var(--pc-line);
        border-radius: var(--pc-radius);
        background: var(--pc-bg);
        overflow: hidden;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      .box:hover:not(:has(input:disabled)) {
        border-color: color-mix(in srgb, var(--pc-line) 65%, currentColor);
      }
      .box:focus-within {
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .box.invalid {
        border-color: var(--pc-error);
      }
      .box input {
        flex: 1 1 0;
        width: 0;
        min-width: 0;
        padding: 3px 4px;
        border: 0;
        outline: 0;
        background: transparent;
        appearance: textfield;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }
      .box input::-webkit-inner-spin-button,
      .box input::-webkit-outer-spin-button {
        -webkit-appearance: none;
      }
      .box button {
        align-self: stretch;
        flex: none;
        min-width: 24px;
        padding: 0 5px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--pc-muted);
        transition: background-color 0.12s, color 0.12s;
      }
      .box button:hover:enabled {
        background: var(--pc-soft);
        color: inherit;
      }
      .box button:focus-visible {
        outline-offset: -2px;
      }
      .unit {
        padding-inline-end: 4px;
        user-select: none;
      }
      @media (pointer: coarse) {
        .box button {
          min-width: 40px;
          min-height: 44px;
        }
      }
    `
  ];
  apply(value, reset = false) {
    const { onChange, onReset } = this.config;
    if (!this.validate(value)) return false;
    if (reset && onReset) {
      this.cancelDraft();
      onReset();
    } else {
      this.discard();
      if (value !== this.config.value) onChange?.(value);
    }
    this.requestUpdate();
    return true;
  }
  commit(input) {
    if (!this.isConnected || this.config.disabled || this.draft == null) return true;
    if (!input.validity.valid) {
      this.rejected = null;
      this.setError(input.validationMessage);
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
    const increment = this.config.increment ?? step;
    const amount = Number.isFinite(increment) && increment > 0 ? increment : 1;
    const next = Number(((current ?? Math.max(min ?? 0, 0)) + direction * amount).toPrecision(15));
    this.apply(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next)));
  }
  render() {
    const { label = '', value, min, max, step, unit, hint, disabled, onReset } = this.config;
    const displayed = this.draft ?? (Number.isFinite(value) ? String(value) : '');
    const current = this.draft != null && this.draft !== '' ? Number(this.draft) : value;
    return html`<div class="field">
      ${this.caption('数字输入', onReset && (() => this.apply(undefined, true)))}
      <div class=${'box' + (this.error ? ' invalid' : '')}>
        <button
          type="button"
          aria-label=${'减小' + label}
          ?disabled=${disabled || (min != null && Number.isFinite(current) && current <= min)}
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
          aria-describedby=${[hint && 'hint', this.error && !this.config.onFeedback && 'error']
            .filter(Boolean)
            .join(' ') || nothing}
          aria-description=${this.error && this.config.onFeedback ? this.error : nothing}
          .value=${live(displayed)}
          @input=${(e) => {
            const needUpdate = (this.draft === null && this.config.showDraft) || min != null || max != null;
            this.draft = e.target.value;
            this.clearError();
            if (needUpdate) this.requestUpdate();
            if (this.config.onPreview) {
              const next = this.draft === '' ? undefined : e.target.valueAsNumber;
              const valid = e.target.validity.valid && !this.config.validate?.(next);
              this.config.onPreview(valid ? next : value);
            }
          }}
          @blur=${(e) => this.commit(e.target)}
          @keydown=${(e) => {
            if (e.key === 'Escape' && !e.isComposing && (this.draft !== null || this.error)) {
              e.preventDefault();
              e.stopPropagation();
              const hadError = Boolean(this.error);
              this.cancelDraft();
              if (!hadError) this.config.onFeedback?.('');
            }
            if (e.key === 'Enter' && this.commit(e.target)) e.target.blur();
          }}
        />
        ${unit ? html`<span class="unit">${unit}</span>` : nothing}
        <button
          type="button"
          aria-label=${'增大' + label}
          ?disabled=${disabled || (max != null && Number.isFinite(current) && current >= max)}
          @mousedown=${(e) => e.preventDefault()}
          @click=${() => this.stepBy(1)}
        >
          ＋
        </button>
      </div>
      ${hint ? html`<span class="hint" id="hint">${hint}</span>` : nothing} ${this.feedback()}
    </div>`;
  }
}
register('gpc-number', NumberField);
