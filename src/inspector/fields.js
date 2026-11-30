import { css, html, nothing } from 'lit';
import { PanelControl, register } from '../shared.js';

let nextInputId = 0;

/** A native label, optional source and unit around the host's existing input (slot="control"). */
class FieldLabel extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host([has-control]) {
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
        gap: 4px;
        min-width: 0;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .value:hover:not(:has([disabled])) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .value:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .prefix {
        flex: none;
        padding-inline-start: 7px;
        font-size: 11px;
        font-weight: 500;
        color: var(--pc-muted);
        user-select: none;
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
        font-variant-numeric: tabular-nums;
      }
      .unit {
        padding-inline-end: 7px;
      }
      .alone {
        display: flex;
        gap: 6px;
        align-items: baseline;
      }
      .alone > .empty-control {
        display: none;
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
    const { label = '', unit, prefix, source, htmlFor } = this.config;
    const input = this.querySelector(':scope > [slot=control]');
    this.toggleAttribute('has-control', Boolean(input));
    if (input && !input.id) input.id = 'gpc-input-' + ++nextInputId;
    // Native label/control association only crosses nodes belonging to the same DOM tree.
    this.caption.htmlFor = input?.id || htmlFor || '';
    if (this.caption.textContent !== label) this.caption.textContent = label;
    return html`<div class=${input ? 'field' : 'alone'}>
      <span class="caption"
        ><slot name="caption"></slot>${source ? html`<small>${source}</small>` : nothing}</span
      >
      <span class=${input ? 'value' : unit ? '' : 'empty-control'}
        >${input && prefix ? html`<span class="prefix" aria-hidden="true">${prefix}</span>` : nothing}<slot name="control" @slotchange=${() => this.requestUpdate()}></slot> ${unit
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

/** Quiet (i / !) icon trigger that discloses field hints, override notices, source and native path in a popover. */
class InfoHint extends PanelControl {
  static properties = { open: { state: true } };
  static styles = [
    PanelControl.styles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
        flex: none;
      }
      .trigger {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        min-height: 18px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: var(--pc-muted);
        transition: background-color 140ms ease, color 140ms ease;
      }
      .trigger:hover:enabled,
      .trigger[aria-expanded='true'] {
        background: var(--pc-soft);
        color: inherit;
      }
      .trigger.warn {
        color: var(--pc-warning);
      }
      .trigger.warn:hover:enabled,
      .trigger.warn[aria-expanded='true'] {
        background: color-mix(in srgb, currentColor 14%, transparent);
      }
      .trigger svg {
        width: 14px;
        height: 14px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.55;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .popover {
        margin: 0;
        padding: 10px 11px;
        position: fixed;
        inset: auto;
        width: min(288px, calc(100vw - 16px));
        border: 1px solid var(--pc-line);
        border-radius: 10px;
        background: var(--pc-popup);
        color: inherit;
        box-shadow: var(--pc-shadow-floating);
        font-size: 12px;
        line-height: 1.5;
        text-align: start;
      }
      .popover:not(:popover-open) {
        display: none;
      }
      .popover:popover-open {
        display: grid;
        gap: 7px;
      }
      .pop-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }
      .pop-title {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-weight: 600;
        min-width: 0;
      }
      .pop-title svg {
        width: 14px;
        height: 14px;
        flex: none;
        fill: none;
        stroke: var(--pc-accent);
        stroke-width: 1.6;
        stroke-linecap: round;
      }
      .pop-title.warn svg {
        stroke: var(--pc-warning);
      }
      .close {
        flex: none;
        display: grid;
        place-items: center;
        width: 20px;
        height: 20px;
        min-height: 20px;
        padding: 0;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--pc-muted);
      }
      .close:hover:enabled {
        background: var(--pc-soft);
        color: inherit;
      }
      .desc {
        margin: 0;
        color: var(--pc-muted);
        overflow-wrap: anywhere;
      }
      .meta {
        display: grid;
        gap: 3px;
        padding: 6px 8px;
        border-radius: 7px;
        border: 1px solid var(--pc-line);
        background: var(--pc-soft);
        color: var(--pc-muted);
        font: 11px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace;
        overflow-wrap: anywhere;
      }
      .actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 6px;
        padding-top: 6px;
        border-top: 1px solid var(--pc-line);
      }
      .actions button {
        padding: 3px 8px;
        min-height: 24px;
        font-size: 11.5px;
        border-color: color-mix(in srgb, var(--pc-accent) 40%, var(--pc-line));
        background: var(--pc-tint);
        color: var(--pc-accent);
        font-weight: 500;
      }
      @media (pointer: coarse) {
        .trigger {
          width: 30px;
          height: 30px;
          min-height: 30px;
        }
      }
    `
  ];
  constructor() {
    super();
    this.open = false;
    this.onDocPointer = (e) => {
      if (!this.open) return;
      const path = e.composedPath();
      const pop = this.renderRoot.querySelector('.popover');
      const trig = this.renderRoot.querySelector('.trigger');
      if (!path.includes(pop) && !path.includes(trig)) this.closePopover();
    };
    this.onDocKey = (e) => {
      if (this.open && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.closePopover();
        this.renderRoot.querySelector('.trigger')?.focus();
      }
    };
    this.onReposition = () => {
      if (this.open) this.positionPopover();
    };
  }
  disconnectedCallback() {
    this.closePopover();
    super.disconnectedCallback();
  }
  positionPopover() {
    const trig = this.renderRoot.querySelector('.trigger');
    const pop = this.renderRoot.querySelector('.popover');
    if (!trig || !pop) return;
    const r = trig.getBoundingClientRect();
    const pw = pop.offsetWidth || 280;
    const ph = pop.offsetHeight || 120;
    let bounds = null;
    for (let cur = this; cur; ) {
      if (cur instanceof Element && cur.matches('.workbench-panel, [data-gpc-panel], aside')) {
        const b = cur.getBoundingClientRect();
        if (b.width >= pw + 12) {
          bounds = b;
          break;
        }
      }
      const root = cur.getRootNode?.();
      cur = cur.parentElement || (root instanceof ShadowRoot ? root.host : null);
    }
    const minLeft = bounds ? Math.max(8, bounds.left + 8) : 8;
    const maxLeft = bounds ? Math.min(window.innerWidth - pw - 8, bounds.right - pw - 8) : window.innerWidth - pw - 8;
    const preferred = bounds ? r.left - 8 : r.left + r.width / 2 - pw / 2;
    const left = Math.max(minLeft, Math.min(preferred, Math.max(minLeft, maxLeft)));
    const top = r.bottom + 6 + ph <= window.innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - ph - 6);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }
  async openPopover() {
    if (this.open) return;
    this.open = true;
    await this.updateComplete;
    const pop = this.renderRoot.querySelector('.popover');
    if (pop && !pop.matches(':popover-open')) {
      try {
        pop.showPopover();
      } catch {}
    }
    this.positionPopover();
    window.addEventListener('pointerdown', this.onDocPointer, true);
    window.addEventListener('keydown', this.onDocKey, true);
    window.addEventListener('resize', this.onReposition);
    window.addEventListener('scroll', this.onReposition, true);
  }
  closePopover() {
    window.removeEventListener('pointerdown', this.onDocPointer, true);
    window.removeEventListener('keydown', this.onDocKey, true);
    window.removeEventListener('resize', this.onReposition);
    window.removeEventListener('scroll', this.onReposition, true);
    const pop = this.renderRoot?.querySelector('.popover');
    if (pop?.matches(':popover-open')) {
      try {
        pop.hidePopover();
      } catch {}
    }
    this.open = false;
  }
  iconGlyph(warn) {
    return warn
      ? html`<svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 4.8v3.6" />
          <circle cx="8" cy="11.2" r="0.65" fill="currentColor" stroke="none" />
        </svg>`
      : html`<svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 7.2v3.3" />
          <circle cx="8" cy="4.8" r="0.6" fill="currentColor" stroke="none" />
        </svg>`;
  }
  render() {
    const { kind = 'info', title, text, meta, actions, ariaLabel } = this.config;
    if (!text && !meta?.length && !actions?.length) return nothing;
    const warn = kind === 'warn';
    const label = ariaLabel || title || (warn ? '查看生效注意' : '查看字段说明');
    return html`<button
        type="button"
        class=${'trigger' + (warn ? ' warn' : '')}
        aria-label=${label}
        aria-haspopup="dialog"
        aria-expanded=${String(this.open)}
        title=${label}
        @click=${(e) => {
          e.stopPropagation();
          if (this.open) this.closePopover();
          else this.openPopover();
        }}
      >
        ${this.iconGlyph(warn)}
      </button>
      <div class="popover" popover="manual" role="dialog" aria-label=${title || label}>
        <div class="pop-head">
          <span class=${'pop-title' + (warn ? ' warn' : '')}>${this.iconGlyph(warn)}<span>${title || (warn ? '生效说明' : '字段详情')}</span></span>
          <button type="button" class="close" aria-label="关闭说明" @click=${() => this.closePopover()}>×</button>
        </div>
        ${text ? html`<p class="desc">${text}</p>` : nothing}
        ${meta?.length
          ? html`<div class="meta">
              ${meta.map((entry) =>
                typeof entry === 'string'
                  ? html`<div>${entry}</div>`
                  : html`<div>${entry.label ? entry.label + '：' : ''}${entry.value}</div>`
              )}
            </div>`
          : nothing}
        ${actions?.length
          ? html`<div class="actions">
              ${actions.map(
                (a) => html`<button
                  type="button"
                  ?disabled=${a.disabled}
                  @click=${() => {
                    this.closePopover();
                    a.onClick?.();
                  }}
                >
                  ${a.label}
                </button>`
              )}
            </div>`
          : nothing}
      </div>`;
  }
}
register('gpc-info-hint', InfoHint);
