import { html } from 'lit';
import { register } from '../shared.js';
import { InputField } from './field.js';

class TextField extends InputField {
  draft = null;
  willUpdate(changes) {
    const previous = changes.get('config');
    if (previous && previous.value !== this.config.value) this.draft = null;
  }
  updated() {
    const input = this.querySelector('input') ?? this.renderRoot.querySelector('input');
    const value = this.draft ?? this.config.value ?? '';
    if (input.value !== value) input.value = value;
  }
  preview(input) {
    this.draft = input.value;
    this.config.onPreview?.(this.draft);
  }
  commit() {
    if (!this.isConnected || this.config.disabled || this.draft === null) return;
    const value = this.draft;
    this.draft = null;
    if (value !== (this.config.value ?? '')) this.config.onChange?.(value);
  }
  render() {
    const { label, disabled, placeholder = '' } = this.config;
    return html`<div class="field">
      ${this.caption('单行文本')}
      <div
        @input=${(e) => {
          if (!e.isComposing) this.preview(e.target);
        }}
        @focusout=${() => this.commit()}
        @keydown=${(e) => {
          if (e.isComposing || e.keyCode === 229) return;
          if (e.key === 'Enter') e.target.blur();
          if (e.key === 'Escape' && this.draft !== null) {
            this.draft = null;
            this.config.onPreview?.(this.config.value ?? '');
            this.requestUpdate();
          }
        }}
      >
        ${this.querySelector('input')
          ? html`<slot></slot>`
          : html`<input
              class="control"
              id="input"
              aria-label=${label ?? ''}
              type="text"
              placeholder=${placeholder}
              ?disabled=${disabled}
            />`}
      </div>
    </div>`;
  }
}
register('gpc-text', TextField);
