import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { register } from '../shared.js';
import { InputField, optionsOf } from './field.js';

class SwitchField extends InputField {
  static styles = [
    InputField.styles,
    css`
      .switch {
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 28px;
      }
      .caption {
        flex: 1;
      }
      input[type='checkbox'] {
        appearance: none;
        flex: none;
        position: relative;
        width: 34px;
        height: 20px;
        padding: 0;
        margin: 0;
        border-radius: 12px;
        border: 1px solid var(--pc-muted);
        background: var(--pc-soft);
        cursor: pointer;
      }
      input::after {
        content: '';
        position: absolute;
        width: 14px;
        height: 14px;
        top: 2px;
        left: 2px;
        border-radius: 50%;
        background: var(--pc-muted);
      }
      input:checked {
        background: var(--pc-accent);
        border-color: var(--pc-accent);
      }
      input:checked::after {
        transform: translateX(14px);
        background: var(--pc-bg);
      }
      @media (pointer: coarse) {
        .switch,
        .caption label {
          min-height: 44px;
          align-content: center;
        }
      }
    `
  ];
  render() {
    const { label, value, disabled, onChange } = this.config;
    return html`<div class="switch">
      ${this.caption('布尔开关')}<input
        id="input"
        type="checkbox"
        aria-label=${label ?? ''}
        .checked=${live(Boolean(value))}
        ?disabled=${disabled}
        @change=${(e) => {
          onChange?.(e.target.checked);
          this.requestUpdate();
        }}
      />
    </div>`;
  }
}

class SelectField extends InputField {
  static styles = [
    InputField.styles,
    css`
      .select {
        position: relative;
        display: block;
      }
      .sample {
        position: absolute;
        left: 9px;
        width: 17px;
        top: 50%;
        border-top: 2px solid currentColor;
        pointer-events: none;
      }
      .select:has(.sample) select {
        padding-inline-start: 32px;
      }
      select:disabled {
        opacity: 0.5;
      }
    `
  ];
  updated() {
    // Hosts with native option groups or an expanded mapping list keep ownership of that select.
    if (this.querySelector('select')) return;
    const select = this.renderRoot.querySelector('select');
    if (select && select.value !== String(this.config.value ?? '')) select.value = this.config.value ?? '';
  }
  render() {
    const { label, value, disabled, options, onChange, lineSample } = this.config;
    return html`<div class="field">
      ${this.caption('枚举下拉')}
      <div class="select">
        ${lineSample && ['solid', 'dashed', 'dotted'].includes(value)
          ? html`<span class="sample" style=${'border-top-style:' + value} aria-hidden="true"></span>`
          : nothing}
        <slot @slotchange=${() => this.requestUpdate()}></slot>${this.querySelector('select')
          ? nothing
          : html`<select
              class="control"
              id="input"
              aria-label=${label ?? ''}
              ?disabled=${disabled}
              @change=${(e) => {
                onChange?.(e.target.value);
                this.requestUpdate();
              }}
            >
              ${optionsOf(options).map(
                (o) => html`<option value=${o.value} ?disabled=${o.disabled}>${o.label}</option>`
              )}
            </select>`}
      </div>
    </div>`;
  }
}

class SegmentsField extends InputField {
  static styles = [
    InputField.styles,
    css`
      .segments {
        display: flex;
        flex-wrap: wrap;
        gap: 2px;
        padding: 3px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-soft);
      }
      .segments label {
        display: grid;
        flex: 1 1 auto;
        position: relative;
        min-width: 0;
        text-align: center;
      }
      .segments input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }
      .segments span {
        border-radius: 4px;
        padding: 4px 6px;
        color: var(--pc-muted);
      }
      .segments input:checked + span {
        color: var(--pc-accent);
        background: var(--pc-tint);
        font-weight: 600;
      }
      .segments input:focus-visible + span {
        outline: 2px solid var(--pc-accent);
        outline-offset: -2px;
      }
      .segments input:disabled + span {
        opacity: 0.5;
      }
      @media (pointer: coarse) {
        .segments span {
          min-height: 44px;
          align-content: center;
        }
      }
    `
  ];
  render() {
    const { label, value, disabled, onChange, options, hint } = this.config;
    return html`<div class="field">
      ${this.caption('分段单选', this.config.onReset, this.focusChoice)}
      <div class="segments" role="radiogroup" aria-label=${label ?? ''} aria-disabled=${Boolean(disabled)}>
        ${optionsOf(options).map(
          (o) =>
            html`<label
              ><input
                type="radio"
                name="choice"
                value=${o.value}
                ?disabled=${disabled || o.disabled}
                .checked=${live(o.value === value)}
                @change=${(e) => {
                  if (e.target.checked) onChange?.(o.value);
                  this.requestUpdate();
                }}
              /><span>${o.label}</span></label
            >`
        )}
      </div>
      ${hint ? html`<span class="hint">${hint}</span>` : nothing}
    </div>`;
  }
  focusChoice() {
    const radio = this.renderRoot.querySelector('input:enabled:checked') ?? this.renderRoot.querySelector('input:enabled');
    radio?.focus();
  }
}
register('gpc-switch', SwitchField);
register('gpc-select', SelectField);
register('gpc-segments', SegmentsField);
