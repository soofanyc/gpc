import { css, html, nothing } from 'lit';
import { PanelControl } from '../shared.js';

/** Label, optional single-property reset and theme shared by the five input controls. */
export class InputField extends PanelControl {
  static properties = { error: { state: true } };

  constructor() {
    super();
    this.error = '';
  }
  setError(message) {
    if (this.error === message) return;
    this.error = message;
    this.config.onFeedback?.(message);
  }
  validate(value) {
    const message = this.config.validate?.(value) || '';
    this.rejected = message ? { value } : null;
    this.setError(message);
    return !message;
  }
  clearError() {
    this.rejected = null;
    this.setError('');
  }
  feedback() {
    return this.error && !this.config.onFeedback
      ? html`<gpc-feedback id="error" .config=${{ kind: 'error', text: this.error }}></gpc-feedback>`
      : nothing;
  }

  static styles = [
    PanelControl.styles,
    css`
      .field {
        display: grid;
        min-width: 0;
        gap: 4px;
      }
      .caption {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .caption gpc-field-label {
        flex: 1 1 auto;
        min-width: 0;
      }
      .caption small,
      .unit,
      .hint {
        font-size: 0.86em;
        color: var(--pc-muted);
      }
      gpc-reset {
        margin-inline-start: auto;
      }
      .control,
      ::slotted(input),
      ::slotted(select) {
        width: 100%;
        min-width: 0;
        min-height: 32px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
        color: inherit;
        padding: 4px 8px;
        font: inherit;
      }
      :host([compact]) .caption {
        display: none;
      }
      :host([hidden]) {
        display: none;
      }
      @media (pointer: coarse) {
        .control,
        ::slotted(input),
        ::slotted(select) {
          min-height: 44px;
        }
        ::slotted(input),
        ::slotted(select) {
          font-size: 16px;
        }
      }
    `
  ];
  caption(kind, reset = this.config.onReset, focusGroup) {
    const { label, disabled, showKind } = this.config;
    return html`<div class="caption">
      <gpc-field-label
        .config=${{ label: this.config.caption ?? label, htmlFor: focusGroup ? undefined : 'input' }}
        @click=${focusGroup ?? nothing}
      ></gpc-field-label
      >${showKind ? html`<small>${kind}</small>` : nothing}
      ${this.config.showDraft && this.draft != null ? html`<small>草稿</small>` : nothing}
      ${reset ? html`<gpc-reset .config=${{ label, disabled, onReset: reset }}></gpc-reset>` : nothing}
    </div>`;
  }
}

/** A host can supply an ordered option list or a value-to-label map. Values are strings. */
export function optionsOf(options = {}) {
  return Array.isArray(options)
    ? options
    : Object.entries(options).map(([value, label]) => ({ value, label }));
}
