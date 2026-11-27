import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../shared.js';
import './typed.js';

/** Keep two field identities, their reset targets and their drafts independent. */
class FieldPair extends PanelControl {
  static properties = { issue: { state: true } };
  static styles = [
    PanelControl.styles,
    css`
      :host {
        container-type: inline-size;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .stack {
        grid-template-columns: minmax(0, 1fr);
      }
      .hint {
        color: var(--pc-muted);
        font-size: 0.86em;
        margin: 5px 0 0;
      }
      gpc-feedback {
        margin-top: 4px;
      }
      @container (max-width:190px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      @media (pointer: coarse) {
        .pair:not(.stack) {
          grid-template-columns: repeat(auto-fit, minmax(min(145px, 100%), 1fr));
        }
      }
    `
  ];
  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) return this.cancelDraft();
    const fields = next.fields ?? [];
    for (const child of this.renderRoot?.querySelector('.pair')?.children ?? []) {
      const field = fields.find(f => f.key === child.config.key);
      if (!field || field.disabled || (field.scope ?? next.scope) !== child.config.scope) child.cancelDraft?.();
    }
    if (this.issue && !fields.some(f => f.key === this.issue.key)) this.issue = undefined;
  }
  /** Discard pending inputs and their shared validation message. */
  cancelDraft() {
    this.issue = undefined;
    this.cancelChildDrafts('gpc-text, gpc-number, gpc-typed-value');
  }
  check(field, next) {
    const { fields, validatePair } = this.config;
    const local = field.validate?.(next);
    if (local || !validatePair) return local;
    const values = fields.map((f) =>
      f.key === field.key ? (next === undefined ? f.defaultValue : next) : f.value
    );
    return validatePair(...values);
  }
  render() {
    const c = this.config,
      fields = c.fields ?? [];
    return html`<div
        role="group"
        aria-label=${c.label ?? ''}
        class=${fields.some((f) => f.kind === 'segments') ? 'pair stack' : 'pair'}
      >
        ${fields.map((field) => keyed(field.key, this.child(field)))}
      </div>
      ${this.issue
        ? html`<gpc-feedback .config=${{ kind: 'error', text: this.issue.message }}></gpc-feedback>`
        : nothing}
      ${c.hint ? html`<p class="hint">${c.hint}</p>` : nothing}`;
  }
  child(field) {
    const key = field.key;
    const owner = this.config;
    const config = {
      ...field,
      scope: field.scope ?? this.config.scope,
      showDraft: true,
      disabled: this.config.disabled || field.disabled,
      validate: (v) => this.check(field, v),
      onFeedback: (message) => {
        if (message && (this.issue?.key !== key || this.issue.message !== message))
          this.issue = { key, message };
        else if (!message && this.issue?.key === key) this.issue = undefined;
      },
      onChange: (v) => owner.onChange?.(key, v),
      onReset: field.resettable ? () => owner.onReset?.(key) : undefined
    };
    if (field.kind === 'segments') return html`<gpc-segments .config=${config}></gpc-segments>`;
    if (field.kind === 'typed') return html`<gpc-typed-value .config=${config}></gpc-typed-value>`;
    return html`<gpc-number .config=${config}></gpc-number>`;
  }
}
class RangeField extends FieldPair {}
class PositionField extends FieldPair {}
register('gpc-range', RangeField);
register('gpc-position', PositionField);
