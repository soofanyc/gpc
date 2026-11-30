import { css, html } from 'lit';
import { PanelControl, register } from '../shared.js';

/** Keyword field. onChange receives the raw text, including '' when cleared. */
class SearchField extends PanelControl {
  static properties = { term: { state: true } };
  static styles = [PanelControl.styles, css`
    label { display:block; margin-bottom:4px; }
    :host([compact]) label { display:none; }
    .box { display:flex; align-items:center; gap:7px; min-height:30px; padding:0 3px 0 9px;
      border:1px solid var(--pc-field-border); border-radius:var(--pc-radius); background:var(--pc-field-bg);
      transition:background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease; }
    .box:hover:not(:has(input:disabled)) { background:var(--pc-field-hover); border-color:var(--pc-field-hover-border); }
    .box:focus-within { background:var(--pc-bg); border-color:var(--pc-accent); box-shadow:0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent); }
    .lens { position:relative; flex:none; width:12px; height:12px; margin-right:2px;
      border:1.5px solid var(--pc-muted); border-radius:50%; }
    .lens::after { content:''; position:absolute; width:6px; height:1.5px; right:-4px; bottom:-2px;
      transform:rotate(45deg); background:var(--pc-muted); }
    input[type=search] { width:0; flex:1; border:0; background:transparent; outline:none; padding:4px 0; }
    input[type=search]:hover:enabled, input[type=search]:focus { background:transparent; border:0; }
    input::-webkit-search-cancel-button { appearance:none; }
    button { flex:none; width:26px; height:26px; padding:0; background:transparent; border:0;
      color:var(--pc-muted); font-size:18px; line-height:1; }
    @media (pointer:coarse) { .box, button { min-height:44px; } button { min-width:44px; } }
  `];
  term = '';
  composing = false;
  willUpdate(changed) {
    const previous = changed.get('config');
    if (changed.has('config') && previous?.value !== this.config.value) this.term = this.config.value ?? '';
  }
  /** Move focus to the native search input, including when used as a dialog's initial field. */
  focus(options) {
    this.updateComplete.then(() => this.renderRoot.querySelector('input')?.focus(options));
  }
  change(value) {
    if (this.term === value || this.config.disabled) return;
    this.term = value;
    this.config.onChange?.(value);
  }
  clear() {
    this.renderRoot.querySelector('input').focus();
    this.change('');
  }
  handleKeydown(event) {
    if (event.key === 'Escape' && this.term && !this.composing && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      event.stopPropagation();
      this.clear();
    }
  }
  render() {
    const { label = '搜索', placeholder = '', disabled } = this.config;
    return html`<label for="query">${label}</label><div class="box" @keydown=${this.handleKeydown}>
      <span aria-hidden="true" class="lens"></span>
      <input id="query" type="search" aria-label=${label} .value=${this.term} placeholder=${placeholder}
        ?disabled=${disabled} autocomplete="off" spellcheck="false"
        @compositionstart=${() => { this.composing = true; }}
        @compositionend=${(event) => { this.composing = false; this.change(event.target.value); }}
        @input=${(event) => { if (!this.composing && !event.isComposing) this.change(event.target.value); }}>
      <button type="button" aria-label="清空关键词" title="清空关键词" ?disabled=${disabled}
        ?hidden=${!this.term} @click=${this.clear}>×</button>
    </div>`;
  }
}
register('gpc-search', SearchField);
