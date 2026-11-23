import { css, html, nothing } from 'lit';
import { PanelControl, register } from '../shared.js';
import '../inputs/text.js';
import '../inputs/number.js';
import '../inputs/choice.js';

/** A field that preserves the host's value type. Only committed, validated values reach the host. */
class TypedValue extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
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
  willUpdate(changes) {
    if (changes.has('config') && typeof this.config.value === 'number') this.lastNumber = this.config.value;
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
                showDraft: true,
                label: number.label ?? '系数',
                value: c.value,
                disabled: c.disabled,
                validate: c.validate,
                onChange: (v) => (v === undefined ? c.onReset?.() : c.onChange?.(v))
              }}
            ></gpc-number>`
          : nothing}`;
    }
    const text = {
      label: c.label,
      caption: c.caption,
      value: c.value == null ? '' : String(c.value),
      placeholder: c.placeholder,
      disabled: c.disabled,
      onReset: c.onReset,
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
    return html`<gpc-text .config=${text}></gpc-text> ${c.presets?.length
        ? html`<div class="picks">
            <span>填入</span>${c.presets.map(
              (p) =>
                html`<button
                  type="button"
                  aria-label=${'填入 ' + p}
                  ?disabled=${c.disabled}
                  @mousedown=${(e) => e.preventDefault()}
                  @click=${() => this.renderRoot.querySelector('gpc-text').setDraft(p)}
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
