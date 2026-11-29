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
        gap: 8px;
        min-height: 28px;
      }
      .caption {
        flex: 1;
      }
      .switch .caption gpc-field-label {
        color: inherit;
        font-size: 1em;
      }
      input[type='checkbox'] {
        appearance: none;
        flex: none;
        position: relative;
        width: 34px;
        height: 20px;
        padding: 0;
        margin: 0;
        border-radius: 999px;
        border: 1px solid var(--pc-line);
        background: var(--pc-soft);
        cursor: pointer;
        transition: background-color 0.18s, border-color 0.18s;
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
        transition: transform 0.18s, background-color 0.18s;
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
      .select select.control {
        appearance: none;
        padding-inline-end: 26px;
        height: 30px;
      }
      .chev {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: 13px;
        height: 13px;
        color: var(--pc-muted);
        pointer-events: none;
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
      @media (pointer: coarse) {
        .select select.control {
          height: auto;
          min-height: 44px;
        }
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
    const slotted = Boolean(this.querySelector('select'));
    return html`<div class="field">
      ${this.caption('枚举下拉')}
      <div class="select">
        ${lineSample && ['solid', 'dashed', 'dotted'].includes(value)
          ? html`<span class="sample" style=${'border-top-style:' + value} aria-hidden="true"></span>`
          : nothing}
        <slot @slotchange=${() => this.requestUpdate()}></slot>${slotted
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
              </select>
              <svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M4.5 6.5 8 10l3.5-3.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>`}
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
        min-height: 30px;
        padding: 2px;
        border: 1px solid var(--pc-line);
        border-radius: 7px;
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
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 5px;
        padding: 2px 6px;
        color: var(--pc-muted);
        transition: background-color 0.15s, color 0.15s, box-shadow 0.15s;
      }
      .segments input:checked + span {
        color: var(--pc-accent);
        background: var(--pc-bg);
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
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
          min-height: 40px;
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
