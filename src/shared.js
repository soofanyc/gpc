import { LitElement, css, html, nothing } from 'lit';

/** Shared element property. Assign a new config object to reflect an external value. */
export class PanelControl extends LitElement {
  static properties = { config: { attribute: false } };
  constructor() {
    super();
    this.config = {};
  }
  get config() { return this._config; }
  set config(next) {
    // Switching objects and moving focus can happen before Lit renders the new value.
    const previous = this._config;
    this._config = next;
    if (previous && next !== previous) this.configChanged?.(previous, next);
  }
  /** Release nested field drafts before the panel moves focus or removes their inputs. */
  cancelChildDrafts(selector) {
    for (const field of this.renderRoot?.querySelectorAll(selector) ?? []) field.cancelDraft();
  }
  static styles = css`
    :host {
      display: block;
      min-width: 0;
      --pc-ink: var(--gpc-ink, var(--text-body, var(--ink, light-dark(#203532, #e3eeeb))));
      color: var(--pc-ink);
      font: inherit;
      --pc-bg: var(--gpc-surface, var(--bg-card, var(--surface, light-dark(#fff, #1a282d))));
      --pc-popup: var(--gpc-popup, var(--bg-popup, var(--pc-bg)));
      --pc-soft: var(--gpc-subtle, var(--bg-subtle, var(--subtle, light-dark(#eff5f1, #27363a))));
      --pc-line: var(--gpc-border, var(--border-default, var(--line, light-dark(#cfddd6, #425452))));
      --pc-divider: var(--gpc-divider, color-mix(in srgb, var(--pc-line) 72%, transparent));
      --pc-field-bg: var(--gpc-field-bg, var(--pc-soft));
      --pc-field-hover: var(--gpc-field-hover, color-mix(in srgb, var(--pc-soft) 86%, var(--pc-ink) 5%));
      --pc-field-border: var(--gpc-field-border, transparent);
      --pc-field-hover-border: var(--gpc-field-hover-border, color-mix(in srgb, var(--pc-line) 65%, transparent));
      --pc-muted: var(--gpc-muted, var(--text-muted, var(--muted, light-dark(#536860, #b1c2bc))));
      --pc-accent: var(--gpc-accent, var(--color-primary, var(--accent, light-dark(#186b57, #8ce0c2))));
      --pc-tint: var(--gpc-tint, var(--color-primary-weak, var(--tint, light-dark(#e1f1e8, #263e38))));
      --pc-action-bg: var(--gpc-action-bg, var(--bg-action, var(--pc-accent)));
      --pc-action-border: var(--gpc-action-border, var(--border-action, var(--pc-action-bg)));
      --pc-action-ink: var(--gpc-action-ink, var(--text-on-action, var(--color-primary-contrast, var(--pc-bg))));
      --pc-error: var(--gpc-error, var(--color-error, light-dark(#a92b30, #ffaaa6)));
      --pc-warning: var(--gpc-warning, var(--color-warning, var(--warning, light-dark(#b45309, #f59e0b))));
      --pc-shadow-floating: var(--gpc-shadow-floating, var(--shadow-floating, 0 10px 28px rgba(0, 0, 0, 0.16)));
      --pc-radius: var(--gpc-radius, var(--radius-xs, 6px));
      --pc-scroll-size: var(--gpc-scrollbar-size, var(--scrollbar-size, 4px));
      --pc-scroll-track: var(--gpc-scrollbar-track, var(--scrollbar-track, transparent));
      --pc-scroll-thumb: var(--gpc-scrollbar-thumb, var(--scrollbar-thumb, color-mix(in srgb, var(--pc-muted) 36%, transparent)));
      --pc-scroll-thumb-hover: var(--gpc-scrollbar-thumb-hover, var(--scrollbar-thumb-hover, color-mix(in srgb, var(--pc-muted) 58%, transparent)));
    }
    :host(:hover),
    :host(:focus-within) {
      --gpc-reset-reveal: 1;
    }
    @supports (-moz-appearance: none) {
      * {
        scrollbar-width: var(--scrollbar-width, thin);
        scrollbar-color: var(--pc-scroll-thumb) var(--pc-scroll-track);
      }
    }
    ::-webkit-scrollbar {
      width: var(--pc-scroll-size);
      height: var(--pc-scroll-size);
    }
    ::-webkit-scrollbar-track,
    ::-webkit-scrollbar-corner {
      background: var(--pc-scroll-track);
    }
    ::-webkit-scrollbar-thumb {
      border-radius: 999px;
      background: var(--pc-scroll-thumb);
    }
    ::-webkit-scrollbar-thumb:hover {
      background: var(--pc-scroll-thumb-hover);
    }
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }
    [hidden], :host([hidden]) {
      display: none !important;
    }
    button,
    input,
    select {
      font: inherit;
      color: inherit;
      min-width: 0;
    }
    button,
    select {
      cursor: pointer;
    }
    button {
      border: 1px solid var(--pc-line);
      border-radius: var(--pc-radius);
      background: var(--pc-bg);
      padding: 5px 8px;
    }
    :where(input:not([type='range']):not([type='checkbox']):not([type='radio']), select) {
      border: 1px solid var(--pc-field-border);
      border-radius: var(--pc-radius);
      background: var(--pc-field-bg);
      padding: 5px 8px;
      transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
    }
    :where(input:not([type='range']):not([type='checkbox']):not([type='radio']), select):hover:enabled {
      background: var(--pc-field-hover);
      border-color: var(--pc-field-hover-border);
    }
    :where(input:not([type='range']):not([type='checkbox']):not([type='radio']), select):focus {
      background: var(--pc-bg);
      border-color: var(--pc-accent);
    }
    button:hover:enabled {
      background-color: var(--pc-soft);
    }
    button:disabled,
    input:disabled {
      opacity: 0.45;
      cursor: default;
    }
    :is(button, input, select):focus-visible {
      outline: 2px solid var(--pc-accent);
      outline-offset: 2px;
    }
    button[aria-pressed='true'] {
      border-color: var(--pc-accent);
      background-color: var(--pc-tint);
    }
    .column {
      display: grid;
      gap: 8px;
      min-width: 0;
    }
    .row,
    .heading {
      display: flex;
      gap: 6px;
      align-items: center;
      min-width: 0;
    }
    .heading {
      justify-content: space-between;
      color: var(--pc-muted);
      font-size: 0.9em;
      font-weight: 500;
    }
    .heading-main {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      min-width: 0;
    }
    .heading-main > gpc-reset {
      margin-inline-start: -4px;
    }
    .subtle {
      border: 0;
      background: transparent;
      color: var(--pc-accent);
      padding: 2px 4px;
    }
    .fill {
      flex: 1;
      min-width: 0;
    }
    .error {
      color: var(--pc-error);
      font-size: 0.85em;
    }
    input[aria-invalid='true'] {
      border-color: var(--pc-error);
    }
    .checker {
      background: repeating-conic-gradient(#b6c5c0 0 25%, #eff4f2 0 50%) 0 0/10px 10px;
    }
    .chip {
      display: inline-block;
      width: 22px;
      height: 22px;
      border-radius: 4px;
      overflow: hidden;
      border: 1px solid var(--pc-line);
      flex: none;
    }
    .chip i {
      display: block;
      width: 100%;
      height: 100%;
    }
    input[type='range'],
    input[type='checkbox'] {
      accent-color: var(--pc-accent);
    }
    input[type='range'] {
      min-width: 36px;
      flex: 1;
    }
    .mono {
      font:
        12px/1.5 ui-monospace,
        SFMono-Regular,
        Consolas,
        monospace;
    }
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        transition: none !important;
      }
    }
    @media (pointer: coarse) {
      button,
      select,
      input:not([type='range']):not([type='checkbox']) {
        min-height: 40px;
      }
      input:not([type='range']) {
        font-size: 16px;
      }
    }
  `;
  heading(showReset = true) {
    const { label, onReset, resetAriaLabel, info, disabled } = this.config;
    return label
      ? html`<div class="heading">
          <span class="heading-main"
            >${showReset && onReset
              ? html`<gpc-reset
                  .config=${{
                    label,
                    ariaLabel: resetAriaLabel,
                    disabled,
                    onReset: () => {
                      this.cancelDraft?.();
                      onReset();
                    }
                  }}
                ></gpc-reset>`
              : nothing}<span>${label}</span>${info ? html`<gpc-info-hint .config=${info}></gpc-info-hint>` : nothing}</span
          >
        </div>`
      : nothing;
  }
}

export function register(name, ctor) {
  if (!customElements.get(name)) customElements.define(name, ctor);
}
/** Release the host that received this editor's last temporary fill, palette or ramp. */
export function releasePreview(editor) {
  const release = editor.previewOwner;
  editor.previewOwner = null;
  release?.();
}
export function chip(paint, opacity = 1) {
  return html`<span class="chip checker" aria-hidden="true"><i .style=${'background:' + paint + ';opacity:' + opacity}></i></span>`;
}
export function moveItem(items, from, to) {
  const result = [...items];
  if (from >= 0 && to >= 0 && from < result.length && to < result.length)
    result.splice(to, 0, result.splice(from, 1)[0]);
  return result;
}

/** Shared surface and layout rules for floating [popover] panels across gpc-* controls. */
export const popoverSurfaceStyles = css`
  .gpc-popover {
    margin: 0;
    padding: 10px;
    position: fixed;
    inset: auto;
    border: 1px solid var(--pc-line);
    border-radius: 10px;
    background: var(--pc-popup);
    color: var(--pc-ink);
    box-shadow: var(--pc-shadow-floating);
    font-size: 12px;
    line-height: 1.45;
    text-align: start;
  }
  .gpc-popover:not(:popover-open) {
    display: none;
  }
  .gpc-popover-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 8px;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--pc-divider);
  }
  .gpc-popover-title {
    margin: 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--pc-ink);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .gpc-popover-close {
    flex: none;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    min-height: 22px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--pc-muted);
  }
  .gpc-popover-close:hover:enabled {
    background: var(--pc-soft);
    color: var(--pc-ink);
  }
  .gpc-popover-close svg {
    width: 13px;
    height: 13px;
    stroke: currentColor;
    fill: none;
    stroke-width: 1.75;
    stroke-linecap: round;
  }
`;

/** Position a fixed [popover] near its anchor without overflowing the viewport. */
export function positionFloatingPopover(anchor, popover, { align = 'end', gap = 6, margin = 8 } = {}) {
  if (!anchor || !popover) return;
  const r = anchor.getBoundingClientRect();
  const pw = popover.offsetWidth || 240;
  const ph = popover.offsetHeight || 120;
  const rawLeft = align === 'start' ? r.left : align === 'center' ? r.left + r.width / 2 - pw / 2 : r.right - pw;
  const left = Math.max(margin, Math.min(rawLeft, window.innerWidth - pw - margin));
  const below = r.bottom + gap;
  const above = r.top - ph - gap;
  const top = below + ph <= window.innerHeight - margin || above < margin ? below : above;
  popover.style.left = Math.round(left) + 'px';
  popover.style.top = Math.round(Math.max(margin, Math.min(top, window.innerHeight - ph - margin))) + 'px';
}
