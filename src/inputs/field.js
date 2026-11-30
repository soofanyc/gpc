import { css, html, nothing } from 'lit';
import { PanelControl } from '../shared.js';

/** Label, optional single-property reset and theme shared by the five input controls. */
export class InputField extends PanelControl {
  static properties = { error: { state: true } };

  constructor() {
    super();
    this.error = '';
  }
  setError(message, owner = this.config) {
    if (this.error === message) return;
    this.error = message;
    owner.onFeedback?.(message);
  }
  validate(value) {
    const message = this.config.validate?.(value) || '';
    this.rejected = message ? { value } : null;
    this.setError(message);
    return !message;
  }
  clearError(owner = this.config) {
    this.rejected = null;
    this.setError('', owner);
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
        gap: 3px;
        min-width: 0;
      }
      .caption gpc-field-label {
        flex: 0 1 auto;
        min-width: 0;
        color: var(--pc-muted);
        font-size: 0.9em;
      }
      .caption small,
      .unit,
      .hint {
        font-size: 0.86em;
        color: var(--pc-muted);
      }
      .caption small {
        margin-inline-start: auto;
      }
      .caption > gpc-reset {
        margin-inline-start: -4px;
      }
      .control,
      ::slotted(input),
      ::slotted(select) {
        width: 100%;
        min-width: 0;
        min-height: 30px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        color: inherit;
        padding: 4px 8px;
        font: inherit;
        font-variant-numeric: tabular-nums;
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .control:hover:enabled,
      ::slotted(input:hover:enabled),
      ::slotted(select:hover:enabled) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .control:focus,
      .control:focus-visible,
      ::slotted(input:focus),
      ::slotted(input:focus-visible),
      ::slotted(select:focus),
      ::slotted(select:focus-visible) {
        outline: 0;
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .control[aria-invalid='true'],
      ::slotted(input[aria-invalid='true']) {
        background: var(--pc-bg);
        border-color: var(--pc-error);
      }
      .pill-box {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        min-height: 30px;
        padding: 0 8px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .pill-box:hover:not(:has(input:disabled)) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .pill-box:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .pill-box.invalid {
        background: var(--pc-bg);
        border-color: var(--pc-error);
      }
      .pill-box input,
      .pill-box ::slotted(input) {
        flex: 1 1 0;
        width: 0;
        min-width: 0;
        min-height: 28px;
        padding: 3px 0;
        border: 0;
        background: transparent;
        box-shadow: none;
        outline: 0;
        font: inherit;
        font-variant-numeric: tabular-nums;
      }
      .pill-box input:focus,
      .pill-box ::slotted(input:focus) {
        background: transparent;
        border: 0;
        box-shadow: none;
      }
      .prefix {
        flex: none;
        font-size: 11px;
        font-weight: 500;
        color: var(--pc-muted);
        user-select: none;
        line-height: 1;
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
    const { label, disabled, showKind, resetAriaLabel, info } = this.config;
    return html`<div class="caption">
      ${reset
        ? html`<gpc-reset .config=${{ label, ariaLabel: resetAriaLabel, disabled, onReset: reset }}></gpc-reset>`
        : nothing}
      <gpc-field-label
        .config=${{ label: this.config.caption ?? label, htmlFor: focusGroup ? undefined : 'input' }}
        @click=${focusGroup ?? nothing}
      ></gpc-field-label
      >${info ? html`<gpc-info-hint .config=${info}></gpc-info-hint>` : nothing}
      ${showKind ? html`<small>${kind}</small>` : nothing}
      ${this.config.showDraft && this.draft != null ? html`<small>草稿</small>` : nothing}
    </div>`;
  }
}

/** Text and number inputs preview a draft until the field commits or its owner changes. */
export class DraftField extends InputField {
  draft = null;
  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) this.cancelDraft(previous);
    else if (previous.value !== next.value) this.discard(previous);
  }
  willUpdate(changes) {
    if (changes.has('config') && this.rejected) this.validate(this.rejected.value);
  }
  discard(owner = this.config) {
    this.draft = null;
    this.clearError(owner);
  }
  /** Release this field's preview and error before handing it to another object or resetting it. */
  cancelDraft(owner = this.config, value = owner.value) {
    const hadDraft = this.draft !== null;
    this.discard(owner);
    if (hadDraft) {
      owner.onPreview?.(value);
      this.requestUpdate();
    }
  }
}

/** A host can supply an ordered option list or a value-to-label map. Values are strings. */
export function optionsOf(options = {}) {
  return Array.isArray(options)
    ? options
    : Object.entries(options).map(([value, label]) => ({ value, label }));
}

const KEYWORD_UNITLESS = /^(?:auto|none|inherit|initial|unset|normal|fit-content|max-content|min-content)$/i;
const HAS_UNIT_SUFFIX = /(?:px|%|em|rem|vw|vh|vmin|vmax|ch|ex|fr|deg|rad|turn|ms|s)$/i;

/** Hide trailing unit hint when the current text is empty, a keyword like auto, or already carries a unit. */
export function shouldShowUnit(raw, unit) {
  if (!unit) return false;
  const text = String(raw ?? '').trim();
  if (!text) return false;
  if (KEYWORD_UNITLESS.test(text)) return false;
  if (HAS_UNIT_SUFFIX.test(text)) return false;
  return true;
}
