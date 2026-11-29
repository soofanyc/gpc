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
      color: var(--gpc-ink, var(--ink, light-dark(#203532, #e3eeeb)));
      font: inherit;
      --pc-bg: var(--gpc-surface, var(--surface, light-dark(#fff, #1a282d)));
      --pc-soft: var(--gpc-subtle, var(--subtle, light-dark(#eff5f1, #27363a)));
      --pc-line: var(--gpc-border, var(--line, light-dark(#cfddd6, #425452)));
      --pc-muted: var(--gpc-muted, var(--muted, light-dark(#536860, #b1c2bc)));
      --pc-accent: var(--gpc-accent, var(--accent, light-dark(#186b57, #8ce0c2)));
      --pc-tint: var(--gpc-tint, var(--tint, light-dark(#e1f1e8, #263e38)));
      --pc-error: light-dark(#a92b30, #ffaaa6);
      --pc-scroll-size: var(--gpc-scrollbar-size, var(--scrollbar-size, 5px));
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
    button,
    input:not([type='range']),
    select {
      border: 1px solid var(--pc-line);
      border-radius: 6px;
      background: var(--pc-bg);
      padding: 5px 8px;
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
