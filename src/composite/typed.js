import { css, html, nothing } from 'lit';
import { PanelControl, register } from '../shared.js';
import { shouldShowUnit } from '../inputs/field.js';
import '../inputs/text.js';
import '../inputs/number.js';
import '../inputs/choice.js';

/** Edit a typed value, or host a native CSS input with onPreview(raw) and onFinish(commit). */
class TypedValue extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .slot-box {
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
      .slot-box:hover:not([data-disabled]) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .slot-box:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .slot-box.invalid {
        background: var(--pc-bg);
        border-color: var(--pc-error);
      }
      .slot-box ::slotted(input) {
        flex: 1 1 0;
        width: 0;
        min-width: 0;
        min-height: 28px;
        padding: 3px 0;
        border: 0;
        background: transparent;
        box-shadow: none;
        outline: 0;
        font-variant-numeric: tabular-nums;
      }
      .slot-prefix,
      .slot-unit {
        flex: none;
        font-size: 11px;
        color: var(--pc-muted);
        user-select: none;
      }
      .slot-prefix {
        font-weight: 500;
      }
      .picks {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 6px;
      }
      .picks span,
      .type {
        color: var(--pc-muted);
        font-size: 0.86em;
      }
      .picks button {
        padding: 3px 7px;
        border-color: transparent;
        background: var(--pc-soft);
        font-size: 12px;
      }
      .picks button:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .type {
        margin: 5px 0 0;
      }
      gpc-number {
        margin-top: 6px;
      }
      @media (pointer: coarse) {
        .picks button {
          min-height: 44px;
        }
      }
    `
  ];
  lastNumber = undefined;
  configChanged(previous, next) {
    const switched = previous.scope !== next.scope || previous.format !== next.format;
    if (switched) this.lastNumber = undefined;
    if (typeof next.value === 'number') this.lastNumber = next.value;
    if (switched || next.disabled) this.cancelDraft(previous);
  }
  /** End the old host's CSS edit or discard its nested text or numeric draft. */
  cancelDraft(owner = this.config) {
    this.composing = false;
    this.finishInput(false, owner);
    this.cancelChildDrafts('gpc-text, gpc-number');
  }
  parsed(raw) {
    const text = raw.trim();
    if (!text) return undefined;
    return this.config.parse ? this.config.parse(text) : text;
  }
  message(raw) {
    try {
      return this.config.validate?.(this.parsed(raw)) || '';
    } catch (error) {
      return error.message || '请输入有效的值。';
    }
  }
  updated() {
    const input = this.querySelector('input');
    if (!input) return;
    const {value = '', placeholder = '', disabled, invalid} = this.config;
    if (!this.composing && input.value !== value) input.value = value;
    input.placeholder = placeholder;
    input.disabled = Boolean(disabled);
    input.setAttribute('aria-invalid', String(Boolean(invalid)));
  }
  startInput() {
    if (this.editing || this.config.disabled) return;
    this.editing = true;
    this.config.onStart?.();
  }
  finishInput(commit, owner = this.config) {
    if (!this.editing) return;
    this.editing = false;
    owner.onFinish?.(commit);
  }
  previewInput(event) {
    if (event.isComposing || this.composing || this.config.disabled) return;
    this.startInput();
    this.config.onPreview?.(event.target.value);
  }
  inputKey(event) {
    if (event.isComposing || this.composing || event.keyCode === 229) {
      event.stopPropagation();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.finishInput(false);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!(this.config.invalid && this.config.keepFocusOnError)) event.target.blur();
    }
  }
  nativeSlot() {
    return html`<slot
      @slotchange=${() => this.requestUpdate()}
      @focusin=${this.startInput}
      @focusout=${() => this.finishInput(true)}
      @compositionstart=${() => { this.composing = true; }}
      @compositionend=${event => { this.composing = false; this.previewInput(event); }}
      @input=${this.previewInput}
      @keydown=${this.inputKey}
    ></slot>`;
  }
  fillPreset(value) {
    const input = this.querySelector('input');
    if (!input) return this.renderRoot.querySelector('gpc-text').setDraft(value);
    input.focus();
    input.value = String(value);
    input.dispatchEvent(new Event('input', {bubbles:true}));
  }
  render() {
    const c = this.config;
    if (c.format === 'boolean-number') {
      const mode =
        typeof c.value === 'number' ? 'number' : c.value === true ? 'true' : c.value === false ? 'false' : '';
      const number = c.number ?? {};
      return html`<gpc-segments
          .config=${{
            label: c.label,
            disabled: c.disabled,
            value: mode,
            onReset: c.onReset,
            options: { false: '关闭', true: '开启', number: '指定系数' },
            onChange: (next) =>
              c.onChange?.(
                next === 'number' ? (this.lastNumber ?? number.defaultValue ?? 0) : next === 'true'
              )
          }}
        ></gpc-segments>
        ${mode === 'number'
          ? html`<gpc-number
              .config=${{
                ...number,
                scope: c.scope,
                showDraft: true,
                label: number.label ?? '系数',
                value: c.value,
                disabled: c.disabled,
                validate: c.validate,
                onChange: (v) => (v === undefined && c.onReset ? c.onReset() : c.onChange?.(v))
              }}
            ></gpc-number>`
          : nothing}`;
    }
    const text = {
      scope: c.scope,
      label: c.label,
      caption: c.caption,
      prefix: c.prefix,
      unit: c.unit,
      value: c.value == null ? '' : String(c.value),
      placeholder: c.placeholder,
      disabled: c.disabled,
      onReset: c.onReset,
      resetAriaLabel: c.resetAriaLabel,
      info: c.info,
      showDraft: true,
      draftHint: '回车或移出输入框应用，Esc 放弃。',
      onFeedback: c.onFeedback,
      validate: (raw) => this.message(raw),
      validateReset: () => c.validate?.(undefined),
      onChange: (raw) => {
        const v = this.parsed(raw);
        if (v === undefined && c.onReset) c.onReset();
        else if (v !== c.value) c.onChange?.(v);
      }
    };
    const type =
      c.value == null ? '' : { number: '数值', string: '字符串', boolean: '布尔值' }[typeof c.value];
    const input = this.querySelector('input');
    const wrapSlot = Boolean(input && (c.prefix || c.unit));
    const showSlotUnit = wrapSlot && shouldShowUnit(input.value || c.value, c.unit);
    return html`${wrapSlot
        ? html`<div class=${'slot-box' + (c.invalid ? ' invalid' : '')} ?data-disabled=${Boolean(c.disabled)}>
            ${c.prefix ? html`<span class="slot-prefix" aria-hidden="true">${c.prefix}</span>` : nothing}
            ${this.nativeSlot()}
            ${showSlotUnit ? html`<span class="slot-unit">${c.unit}</span>` : nothing}
          </div>`
        : this.nativeSlot()}${input ? nothing : html`<gpc-text .config=${text}></gpc-text>`} ${c.presets?.length
        ? html`<div class="picks">
            <span>填入</span>${c.presets.map(
              (p) =>
                html`<button
                  type="button"
                  aria-label=${'填入 ' + p}
                  ?disabled=${c.disabled}
                  @mousedown=${(e) => e.preventDefault()}
                  @click=${() => this.fillPreset(p)}
                >
                  ${p}
                </button>`
            )}
          </div>`
        : nothing}
      ${c.showType && type ? html`<p class="type">生效类型 · ${type}</p>` : nothing}`;
  }
}
register('gpc-typed-value', TypedValue);
