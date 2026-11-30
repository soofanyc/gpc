import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { register } from '../shared.js';
import { InputField } from './field.js';

function roundStep(value, step) {
  if (!Number.isFinite(step) || step <= 0) return Number(value.toPrecision(12));
  const decimals = (String(step).split('.')[1] || '').length;
  return Number(value.toFixed(Math.min(decimals, 6)));
}

function rangeErrorMessage(min, max, unit) {
  const suffix = unit ? ` ${unit}` : '';
  return `请输入 ${min}–${max}${suffix} 的数值。`;
}

/** Generic range slider paired with a compact numeric capsule input. */
class SliderField extends InputField {
  static styles = [
    InputField.styles,
    css`
      .field {
        gap: 6px;
      }
      :host([compact]) .field.with-caption {
        grid-template-columns: max-content minmax(0, 1fr);
        align-items: center;
        gap: 8px;
      }
      :host([compact]) .caption {
        display: flex;
      }
      :host([compact]) .field.with-caption gpc-feedback,
      :host([compact]) .field.with-caption .hint {
        grid-column: 1 / -1;
      }
      .slider-row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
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
        height: 6px;
        transform: translateY(-50%);
        border-radius: 999px;
        pointer-events: none;
      }
      .track::before {
        background: var(--pc-soft);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 12%, transparent);
      }
      .track::after {
        background: linear-gradient(
          to right,
          var(--pc-accent) 0%,
          var(--pc-accent) var(--pct, 0%),
          transparent var(--pct, 0%)
        );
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
      .track input[type='range']:focus-visible {
        outline: 2px solid var(--pc-accent);
        outline-offset: 2px;
        border-radius: 999px;
      }
      .track input[type='range']::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--pc-accent);
        border: 2px solid var(--pc-bg);
        box-shadow: 0 1px 3px #0005, 0 0 0 1px color-mix(in srgb, var(--pc-accent) 45%, transparent);
      }
      .track input[type='range']::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--pc-accent);
        border: 2px solid var(--pc-bg);
        box-shadow: 0 1px 3px #0005, 0 0 0 1px color-mix(in srgb, var(--pc-accent) 45%, transparent);
      }
      .track input[type='range']:disabled {
        cursor: default;
        opacity: 0.55;
      }
      .unit-pill {
        flex: none;
        display: flex;
        align-items: center;
        gap: 2px;
        width: 68px;
        min-height: 28px;
        padding: 0 7px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .unit-pill:hover:not(:has(input:disabled)) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .unit-pill:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .unit-pill[data-invalid] {
        background: var(--pc-bg);
        border-color: var(--pc-error);
      }
      .unit-pill input {
        width: 100%;
        min-width: 0;
        border: 0;
        padding: 0;
        background: transparent;
        color: inherit;
        appearance: textfield;
        text-align: right;
        font: 12px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
        font-variant-numeric: tabular-nums;
      }
      .unit-pill input::-webkit-inner-spin-button,
      .unit-pill input::-webkit-outer-spin-button {
        -webkit-appearance: none;
      }
      .unit-pill input:focus {
        outline: none;
      }
      .unit-pill span {
        flex: none;
        font-size: 11px;
        color: var(--pc-muted);
        user-select: none;
      }
      @media (pointer: coarse) {
        .track {
          height: 28px;
        }
        .unit-pill {
          min-height: 40px;
        }
        .unit-pill input {
          font-size: 16px;
        }
      }
    `
  ];

  text = null;
  previewed = false;

  bounds(owner = this.config) {
    const min = Number.isFinite(owner.min) ? owner.min : 0;
    const max = Number.isFinite(owner.max) && owner.max > min ? owner.max : min + 100;
    const step = Number.isFinite(owner.step) && owner.step > 0 ? owner.step : 1;
    const defaultValue = Number.isFinite(owner.defaultValue) ? owner.defaultValue : min;
    return { min, max, step, defaultValue };
  }

  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) this.cancelDraft(undefined, previous);
    else if (previous.value !== next.value) {
      this.text = null;
      this.previewed = false;
      this.clearError(previous);
    }
  }

  parseAndCheck(input) {
    const { min, max, step } = this.bounds();
    if (input.value === '' || !input.validity.valid) {
      return { ok: false, message: rangeErrorMessage(min, max, this.config.unit) };
    }
    const raw = input.valueAsNumber;
    const num = input.type === 'range' ? roundStep(raw, step) : raw;
    if (!Number.isFinite(num) || num < min || num > max) {
      return { ok: false, message: rangeErrorMessage(min, max, this.config.unit) };
    }
    const custom = this.config.validate?.(num) || '';
    if (custom) return { ok: false, message: custom };
    return { ok: true, value: num };
  }

  commit(input) {
    if (this.text === null || this.config.disabled) return;
    const checked = this.parseAndCheck(input);
    if (!checked.ok) {
      if (this.config.onCancel) this.cancelDraft(checked.message);
      else {
        this.setError(checked.message);
        this.requestUpdate();
      }
      return;
    }
    this.text = null;
    this.previewed = false;
    this.clearError();
    if (checked.value !== this.config.value) this.config.onChange?.(checked.value);
    else this.config.onPreview?.(checked.value);
    this.requestUpdate();
  }

  cancelDraft(message, owner = this.config) {
    const hadDraft = this.text !== null || Boolean(this.error);
    const previewed = this.previewed;
    const { onCancel, onPreview, value } = owner;
    this.text = null;
    this.previewed = false;
    this.clearError(owner);
    if (hadDraft) {
      if (onCancel) onCancel(message);
      else if (previewed) onPreview?.(value);
      this.requestUpdate();
    }
  }

  render() {
    const {
      label = '',
      ariaLabel,
      value,
      unit = '',
      placeholder = '',
      hint,
      disabled,
      hideLabel,
      onPreview,
      onCancel,
      onReset
    } = this.config;
    const { min, max, step, defaultValue } = this.bounds();
    const inputLabel = ariaLabel || label || '滑杆';
    const baseValue = Number.isFinite(value) ? value : defaultValue;
    const displayed = this.text ?? (Number.isFinite(value) ? value : '');
    const numeric = Number(displayed === '' ? baseValue : displayed);
    const clamped = Number.isFinite(numeric) ? Math.max(min, Math.min(max, numeric)) : baseValue;
    const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
    const showCaption = !hideLabel && Boolean(label || onReset || this.config.info);

    return html`<div class=${showCaption ? 'field with-caption' : 'field'}>
      ${showCaption
        ? this.caption(
            '滑杆',
            onReset
              ? () => {
                  this.cancelDraft();
                  onReset();
                }
              : undefined
          )
        : nothing}
      <div class="slider-row">
        <div class="track" style=${`--pct:${pct}%`}>
          <input
            type="range"
            min=${min}
            max=${max}
            step=${step}
            aria-label=${inputLabel + '滑块'}
            ?disabled=${disabled}
            .value=${live(String(clamped))}
            @input=${(e) => {
              const next = roundStep(e.target.valueAsNumber, step);
              this.text = String(next);
              this.previewed = Boolean(onPreview);
              onPreview?.(next);
              this.clearError();
              this.requestUpdate();
            }}
            @change=${(e) => this.commit(e.target)}
            @pointercancel=${() => {
              if (this.text !== null) this.cancelDraft();
            }}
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
            id="input"
            type="number"
            required
            min=${min}
            max=${max}
            step="any"
            aria-label=${inputLabel}
            placeholder=${placeholder}
            ?disabled=${disabled}
            .value=${live(String(displayed))}
            aria-invalid=${Boolean(this.error)}
            aria-describedby=${[hint && 'hint', this.error && !this.config.onFeedback && 'error']
              .filter(Boolean)
              .join(' ') || nothing}
            aria-description=${this.error && this.config.onFeedback ? this.error : nothing}
            @input=${(e) => {
              this.text = e.target.value;
              const checked = this.parseAndCheck(e.target);
              if (checked.ok) {
                this.previewed = Boolean(onPreview);
                onPreview?.(checked.value);
                this.clearError();
              } else {
                if (onCancel) {
                  this.previewed = Boolean(onPreview);
                  onPreview?.(baseValue);
                }
                this.setError(checked.message);
              }
              this.requestUpdate();
            }}
            @change=${(e) => this.commit(e.target)}
            @blur=${(e) => {
              if (this.text !== null) this.commit(e.target);
            }}
            @keydown=${(e) => {
              if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault();
                this.commit(e.target);
                if (!this.error) e.target.blur();
              } else if (e.key === 'Escape' && !e.isComposing && (this.text !== null || this.error)) {
                e.preventDefault();
                e.stopPropagation();
                this.cancelDraft();
              }
            }}
          />
          ${unit ? html`<span>${unit}</span>` : nothing}
        </div>
      </div>
      ${hint ? html`<span id="hint" class="hint">${hint}</span>` : nothing}
      ${this.feedback()}
    </div>`;
  }
}

register('gpc-slider', SliderField);
