import { html, nothing } from 'lit';
import { register } from '../shared.js';
import { DraftField } from './field.js';

class TextField extends DraftField {
  composing = false;
  discard(owner) {
    this.composing = false;
    super.discard(owner);
  }
  cancelDraft(owner = this.config) {
    super.cancelDraft(owner, owner.value ?? '');
  }
  get input() {
    return this.querySelector('input') ?? this.renderRoot?.querySelector('input');
  }
  updated() {
    const input = this.input;
    if (this.disabledInput && (this.disabledInput !== input || !this.config.disabled)) {
      this.disabledInput.disabled = false;
      this.disabledInput = null;
    }
    if (this.config.disabled && input && this.contains(input) && !input.disabled) {
      input.disabled = true;
      this.disabledInput = input;
    }
    if (!input || this.composing) return;
    const value = this.draft ?? this.config.value ?? '';
    if (input.value !== value) input.value = value;
  }
  preview(input) {
    if (this.config.disabled || this.draft === input.value) return;
    if (this.draft === null && this.config.draftHint) this.requestUpdate();
    this.draft = input.value;
    this.clearError();
    this.config.onPreview?.(this.draft);
  }
  /** Fill and focus a text draft. A preset uses the same commit path as keyboard input. */
  setDraft(text) {
    if (this.config.disabled || !this.input) return;
    this.input.focus();
    this.input.value = String(text);
    this.preview(this.input);
  }
  commit() {
    if (!this.isConnected || this.config.disabled || this.draft === null) return true;
    const value = this.draft;
    if (!this.validate(value)) return false;
    this.draft = null;
    if (value !== (this.config.value ?? '')) this.config.onChange?.(value);
    this.requestUpdate();
    return true;
  }
  render() {
    const { label, disabled, placeholder = '', onReset } = this.config;
    return html`<div class="field">
      ${this.caption(
        '单行文本',
        onReset &&
          (() => {
            const message = this.config.validateReset?.() || '';
            if (message) {
              this.setError(message);
              return;
            }
            this.cancelDraft();
            onReset();
          })
      )}
      <div
        @compositionstart=${() => { this.composing = true; }}
        @compositionend=${(e) => {
          if (!this.composing) return;
          this.composing = false;
          this.preview(e.target);
        }}
        @input=${(e) => {
          if (!this.composing && !e.isComposing) this.preview(e.target);
        }}
        @focusout=${() => this.commit()}
        @keydown=${(e) => {
          if (this.composing || e.isComposing || e.keyCode === 229) return;
          if (e.key === 'Enter' && this.commit()) e.target.blur();
          if (e.key === 'Escape' && (this.draft !== null || this.error)) {
            e.preventDefault();
            e.stopPropagation();
            const hadError = Boolean(this.error);
            this.cancelDraft();
            if (!hadError) this.config.onFeedback?.('');
          }
        }}
      >
        <slot @slotchange=${() => this.requestUpdate()}></slot>${this.querySelector('input')
          ? nothing
          : html`<input
              class="control"
              id="input"
              aria-label=${label ?? ''}
              aria-invalid=${Boolean(this.error)}
              aria-describedby=${this.error && !this.config.onFeedback ? 'error' : nothing}
              aria-description=${this.error && this.config.onFeedback ? this.error : nothing}
              type="text"
              placeholder=${placeholder}
              ?disabled=${disabled}
            />`}
      </div>
      ${this.feedback()}
      ${!this.error && this.config.draftHint && this.draft !== null
        ? html`<span class="hint">${this.config.draftHint}</span>`
        : nothing}
    </div>`;
  }
}
register('gpc-text', TextField);
