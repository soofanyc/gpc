import { css, html, nothing } from 'lit';
import { PanelControl, register } from '../shared.js';
import './actions.js';
import './fields.js';

/**
 * Lightweight collapsible inspector group.
 * Supports either HTML attributes (<gpc-section label="外观" open>) or .config = { label, open, ... }.
 * Expanded state never fills the header bar with a heavy solid background.
 */
class Section extends PanelControl {
  static properties = {
    label: { type: String },
    open: { type: Boolean, reflect: true },
    first: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true }
  };

  static styles = [
    PanelControl.styles,
    css`
      :host {
        display: block;
        border-top: 1px solid var(--pc-divider);
      }
      :host(:hover),
      :host(:focus-within) {
        --gpc-reset-reveal: 0;
      }
      :host([first]) {
        border-top: 0;
      }
      .header {
        display: flex;
        align-items: center;
        gap: 4px;
        min-height: 34px;
        padding: 0 var(--gpc-section-px, 0px);
        min-width: 0;
      }
      .header:hover,
      .header:focus-within {
        --gpc-reset-reveal: 1;
      }
      .toggle {
        flex: 1;
        min-width: 0;
        min-height: 34px;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 4px 4px 2px;
        border: 0;
        border-radius: var(--pc-radius);
        background: transparent;
        color: var(--pc-ink);
        text-align: left;
        transition: background-color 120ms ease, color 120ms ease;
      }
      .toggle:hover:enabled {
        background: var(--pc-soft);
      }
      .toggle:focus-visible {
        outline: 2px solid var(--pc-accent);
        outline-offset: -2px;
      }
      .toggle[data-static] {
        cursor: default;
      }
      .toggle[data-static]:hover {
        background: transparent;
      }
      .chev {
        flex: none;
        width: 12px;
        height: 12px;
        stroke: var(--pc-muted);
        fill: none;
        stroke-width: 1.8;
        stroke-linecap: round;
        stroke-linejoin: round;
        transition: transform 120ms ease, stroke 120ms ease;
      }
      :host([open]) .chev {
        transform: rotate(90deg);
      }
      .toggle:hover:enabled .chev {
        stroke: var(--pc-ink);
      }
      .title {
        flex: 0 1 auto;
        min-width: 0;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.3;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .meta {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex: none;
      }
      .actions {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex: none;
      }
      .body {
        padding: var(--gpc-section-body-padding, 4px 0 12px);
      }
      @media (pointer: coarse) {
        .header,
        .toggle {
          min-height: 44px;
        }
      }
    `
  ];

  constructor() {
    super();
    this.label = '';
    this.open = false;
    this.first = false;
    this.disabled = false;
  }

  configChanged(_old, next) {
    if (next && typeof next.open === 'boolean' && next.open !== this.open) {
      this.open = next.open;
    }
  }

  get effectiveOpen() {
    if (this.config?.collapsible === false) return true;
    return typeof this.config?.open === 'boolean' ? this.config.open : this.open;
  }

  toggle() {
    const c = this.config ?? {};
    if (c.collapsible === false || this.disabled || c.disabled) return;
    const next = !this.effectiveOpen;
    if (typeof c.open !== 'boolean') this.open = next;
    c.onToggle?.(next);
    this.dispatchEvent(new CustomEvent('toggle', { detail: { open: next }, bubbles: true, composed: true }));
  }

  render() {
    const c = this.config ?? {};
    const label = c.label ?? this.label;
    const collapsible = c.collapsible !== false;
    const disabled = Boolean(c.disabled ?? this.disabled);
    const isOpen = this.effectiveOpen;
    if (isOpen !== this.open && typeof c.open === 'boolean') this.open = isOpen;

    return html`<div class="header">
        ${c.onReset
          ? html`<gpc-reset
              .config=${{
                label,
                ariaLabel: c.resetAriaLabel,
                disabled,
                onReset: c.onReset
              }}
            ></gpc-reset>`
          : nothing}
        ${collapsible
          ? html`<button
              type="button"
              class="toggle"
              aria-expanded=${String(isOpen)}
              aria-controls="section-body"
              ?disabled=${disabled}
              @click=${() => this.toggle()}
            >
              <svg class="chev" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6 4.5 10 8l-4 3.5" />
              </svg>
              <span class="title">${label}</span>
              ${c.count != null ? html`<gpc-count .config=${{ value: c.count }}></gpc-count>` : nothing}
            </button>`
          : html`<div class="toggle" data-static>
              <span class="title">${label}</span>
              ${c.count != null ? html`<gpc-count .config=${{ value: c.count }}></gpc-count>` : nothing}
            </div>`}
        <span class="meta">
          ${c.info ? html`<gpc-info-hint .config=${c.info}></gpc-info-hint>` : nothing}
        </span>
        <span class="actions" @click=${(e) => e.stopPropagation()}>
          <slot name="actions"></slot>
        </span>
      </div>
      <div id="section-body" class="body" ?hidden=${!isOpen}>
        <slot></slot>
      </div>`;
  }
}

register('gpc-section', Section);
