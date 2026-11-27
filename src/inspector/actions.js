import { css, html, svg, nothing } from 'lit';
import { PanelControl, register } from '../shared.js';

const icons = {
  reset: svg`<path d="M3 4v5h5M3.8 9a6 6 0 1 1 1 6"/>`,
  locate: svg`<path d="M5 15 15 5M6 5h9v9"/>`,
  remove: svg`<path d="M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8 8v6m4-6v6"/>`,
  chip: svg`<path d="m6 6 8 8m0-8-8 8"/>`
};

class ItemAction extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
        max-width: 100%;
      }
      :host([hidden]) {
        display: none;
      }
      button {
        display: inline-flex;
        justify-content: center;
        align-items: center;
        gap: 4px;
        min-height: 24px;
        padding: 2px 4px;
        max-width: 100%;
        text-align: start;
        border: 0;
        background: transparent;
        color: var(--pc-accent);
      }
      button:hover:enabled {
        background: var(--pc-tint);
      }
      svg {
        width: 15px;
        height: 15px;
        flex: none;
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 1.65;
        fill: none;
      }
      .action-remove {
        color: var(--gpc-danger, var(--color-error, var(--pc-error)));
      }
      .action-remove:hover:enabled {
        background: color-mix(in srgb, currentColor 12%, transparent);
      }
      .action-chip {
        background: var(--pc-tint);
        border: 1px solid var(--pc-line);
        padding: 2px 6px 2px 9px;
        border-radius: 20px;
      }
      .action-chip:hover:enabled {
        border-color: var(--pc-accent);
      }
      .action-chip svg {
        width: 13px;
        height: 13px;
      }
      span {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      @media (pointer: coarse) {
        button {
          min-height: 44px;
          min-width: 44px;
        }
      }
    `
  ];
  /** Move focus to the native action, including just-mounted items. */
  focus(options) {
    const button = this.renderRoot?.querySelector('button');
    if (button) button.focus(options);
    else this.updateComplete.then(() => this.renderRoot?.querySelector('button')?.focus(options));
  }
  activate() {
    this.config[this.constructor.callback]?.();
  }
  render() {
    const { kind, callback } = this.constructor;
    const { label = '', ariaLabel, title, disabled } = this.config;
    if (kind === 'reset' && !this.config[callback]) return nothing;
    const text = kind === 'locate' || kind === 'chip';
    const name =
      ariaLabel || (kind === 'reset' ? label + '，自动（默认）' : kind === 'chip' ? '移除' + label : label);
    return html`<button
      type="button"
      class=${'action-' + kind}
      aria-label=${name}
      title=${title || name}
      ?disabled=${disabled || !this.config[callback]}
      @mousedown=${this.keepFieldFocus ?? nothing}
      @click=${this.activate}
    >
      ${text ? html`<span>${label}</span>` : nothing}
      <svg viewBox="0 0 20 20" aria-hidden="true">${icons[kind]}</svg>
    </button>`;
  }
}

/** Remove the authored value for exactly one field through onReset(). */
class Reset extends ItemAction {
  static kind = 'reset';
  static callback = 'onReset';
  get externalField() {
    const id = this.getAttribute('for');
    if (id) return this.getRootNode().getElementById(id);
    const previous = this.previousElementSibling;
    if (previous?.cancelDraft && previous.config.label === this.config.label) return previous;
  }
  keepFieldFocus(event) {
    const host = this.getRootNode().host;
    const field = this.externalField ?? (host instanceof PanelControl && host.cancelDraft ? host : null);
    if (field?.matches(':focus-within')) event.preventDefault();
  }
  activate() {
    const {onReset} = this.config;
    this.externalField?.cancelDraft?.();
    onReset?.();
  }
}
/** Open the host-selected destination through onLocate(). */
class Locate extends ItemAction {
  static kind = 'locate';
  static callback = 'onLocate';
}
/** Remove one identified item through onRemove(). Use an accessible label naming its scope. */
class Remove extends ItemAction {
  static kind = 'remove';
  static callback = 'onRemove';
}
/** Display one condition and invoke onRemove() when its chip is activated. */
class FilterChip extends ItemAction {
  static kind = 'chip';
  static callback = 'onRemove';
}
register('gpc-reset', Reset);
register('gpc-locate', Locate);
register('gpc-remove', Remove);
register('gpc-filter-chip', FilterChip);
