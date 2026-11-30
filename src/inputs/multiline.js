import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';

/**
 * Controlled draft text. The host echoes onDraft(text) into config.value.
 * apply and reset are optional {label, run(text), disabled?} actions, invoked only by their buttons.
 */
class MultilineField extends PanelControl {
  static styles = [PanelControl.styles, css`
    .field { display:grid; gap:5px; }
    .caption, .actions { display:flex; align-items:baseline; gap:6px; flex-wrap:wrap; }
    .caption { justify-content:space-between; }
    label { font-weight:600; }
    small { color:var(--pc-muted); }
    textarea { display:block; width:100%; min-width:0; resize:vertical; padding:8px 10px;
      color:inherit; background:var(--pc-field-bg); border:1px solid var(--pc-field-border); border-radius:var(--pc-radius);
      font:inherit; line-height:1.5; transition:background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease; }
    textarea:hover:enabled { background:var(--pc-field-hover); border-color:var(--pc-field-hover-border); }
    textarea.code { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; }
    textarea:focus, textarea:focus-visible { outline:0; background:var(--pc-bg); border-color:var(--pc-accent); box-shadow:0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent); }
    textarea[aria-invalid=true] { background:var(--pc-bg); border-color:var(--pc-error); }
    textarea:disabled { opacity:.55; }
    .error { margin:0; }
    .actions { margin-block-start:3px; }
    button.primary { background:var(--pc-action-bg); color:var(--pc-action-ink); border-color:var(--pc-action-border); }
    @media (pointer:coarse) { textarea { font-size:16px; } button { min-height:44px; } }
  `];
  render() {
    const { label = '多行文本', value = '', onDraft, apply, reset, status, hint, error, rows = 5,
            placeholder = '', disabled, code } = this.config;
    const button = (action, primary) => action ? html`<button type="button" class=${primary ? 'primary' : ''}
      ?disabled=${disabled || action.disabled} @click=${() => {
        const input = this.renderRoot.querySelector('textarea');
        action.run(input.value);
        if (!primary && this.isConnected) input.focus();
      }}>${action.label}</button>` : nothing;
    return html`<div class="field"><div class="caption"><label for="draft">${label}</label>
      ${status ? html`<small role="status">${status}</small>` : nothing}</div>
      <textarea id="draft" class=${code ? 'code' : ''} rows=${rows} .value=${live(value)} placeholder=${placeholder}
        ?disabled=${disabled} spellcheck="false" aria-invalid=${Boolean(error)}
        aria-describedby=${[hint && 'hint', error && 'error'].filter(Boolean).join(' ') || nothing}
        @input=${event => onDraft?.(event.target.value)}></textarea>
      ${hint ? html`<small id="hint">${hint}</small>` : nothing}
      ${error ? html`<p class="error" id="error" role="alert">${error}</p>` : nothing}
      ${apply || reset ? html`<div class="actions">${button(apply,true)}${button(reset,false)}</div>` : nothing}
    </div>`;
  }
}
register('gpc-multiline', MultilineField);
