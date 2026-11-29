import { css, html, nothing } from 'lit';
import { PanelControl, register } from '../shared.js';

let nextInputId = 0;

/** A native label, optional source and unit around the host's existing input (slot="control"). */
class FieldLabel extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host {
        container-type: inline-size;
      }
      .field {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(62px, 40%) auto;
        align-items: center;
        column-gap: 6px;
      }
      .caption {
        display: grid;
        min-width: 0;
      }
      ::slotted(label) {
        font-weight: 500;
        overflow-wrap: anywhere;
      }
      small,
      .unit {
        font-size: 0.85em;
        color: var(--pc-muted);
      }
      .value {
        display: flex;
        align-items: center;
        gap: 3px;
        min-width: 0;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
      }
      .value:focus-within {
        outline: 2px solid var(--pc-accent);
        outline-offset: 1px;
      }
      ::slotted([aria-invalid='true']) {
        outline: 1px solid var(--pc-error);
      }
      ::slotted([slot='control']) {
        width: 100%;
        min-width: 0;
        min-height: 29px;
        background: transparent;
        color: inherit;
        border: 0;
        border-radius: inherit;
        padding: 4px 6px;
        font: inherit;
      }
      .unit {
        padding-inline-end: 7px;
      }
      .alone {
        display: flex;
        gap: 6px;
        align-items: baseline;
      }
      @container (max-width: 200px) {
        .field {
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 3px 5px;
        }
        .caption {
          grid-column: 1;
          grid-row: 1;
        }
        slot[name='action'] {
          grid-column: 2;
          grid-row: 1;
        }
        .value {
          grid-column: 1/-1;
          grid-row: 2;
        }
      }
      @media (pointer: coarse) {
        ::slotted([slot='control']) {
          min-height: 44px;
          font-size: 16px;
        }
      }
    `
  ];
  connectedCallback() {
    super.connectedCallback();
    if (!this.caption) {
      this.caption = this.ownerDocument.createElement('label');
      this.caption.slot = 'caption';
      this.append(this.caption);
    }
  }
  render() {
    const { label = '', unit, source, htmlFor } = this.config;
    const input = this.querySelector(':scope > [slot=control]');
    if (input && !input.id) input.id = 'gpc-input-' + ++nextInputId;
    // Native label/control association only crosses nodes belonging to the same DOM tree.
    this.caption.htmlFor = input?.id || htmlFor || '';
    if (this.caption.textContent !== label) this.caption.textContent = label;
    return html`<div class=${input ? 'field' : 'alone'}>
      <span class="caption"
        ><slot name="caption"></slot>${source ? html`<small>${source}</small>` : nothing}</span
      >
      <span class=${input ? 'value' : ''}
        ><slot name="control" @slotchange=${() => this.requestUpdate()}></slot> ${unit
          ? html`<span class="unit">${unit}</span>`
          : nothing}</span
      >
      <slot name="action"></slot>
    </div>`;
  }
}
register('gpc-field-label', FieldLabel);

/** The host supplies the field error or the reason why a value is read-only. */
class Feedback extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .message {
        display: flex;
        align-items: baseline;
        gap: 5px;
        font-size: 0.88em;
        color: var(--pc-muted);
      }
      .error {
        color: var(--gpc-danger, var(--color-error, var(--pc-error)));
      }
      i {
        flex: none;
        font: 600 10px/12px sans-serif;
        text-align: center;
        width: 13px;
        height: 13px;
        border: 1px solid currentColor;
        border-radius: 50%;
      }
    `
  ];
  render() {
    const { text, kind = 'hint' } = this.config;
    if (!text) return nothing;
    const error = kind === 'error';
    return html`<span class=${error ? 'message error' : 'message'} role=${error ? 'alert' : nothing}>
      ${kind !== 'hint' ? html`<i aria-hidden="true">${error ? '!' : 'i'}</i>` : nothing}${text}</span
    >`;
  }
}
register('gpc-feedback', Feedback);

/** Read-only type/source label. Light DOM text can also supply the badge content. */
class Tag extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
        max-width: 100%;
      }
      span {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 5px;
        background: var(--pc-soft);
        color: var(--pc-muted);
        font-size: 0.85em;
        overflow-wrap: anywhere;
      }
    `
  ];
  render() {
    return html`<span>${this.config.label ?? html`<slot></slot>`}</span>`;
  }
}
register('gpc-tag', Tag);

/** Display the host's count, including zero. A slotted value works in a tab label. */
class Count extends PanelControl {
  static styles = [
    Tag.styles,
    css`
      span {
        min-width: 1.5em;
        text-align: center;
        color: inherit;
        font-variant-numeric: tabular-nums;
      }
      .sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
    `
  ];
  render() {
    const { value, label } = this.config;
    return html`<span
      >${label ? html`<b class="sr">${label} </b>` : nothing}${value ?? html`<slot></slot>`}</span
    >`;
  }
}
register('gpc-count', Count);
