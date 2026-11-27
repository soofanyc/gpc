import { html, css, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';

/** Controlled solid/gradient selection. The host translates the choice to its paint format. */
class FillMode extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .modes {
        display: flex;
        gap: 3px;
        border-radius: 7px;
        background: var(--pc-soft);
        padding: 3px;
      }
      button {
        flex: 1;
        border: 0;
        background: transparent;
      }
      button[aria-pressed='true'] {
        background: var(--pc-bg);
        color: var(--pc-accent);
        box-shadow: 0 1px 3px #0002;
      }
    `
  ];
  render() {
    const { value, label = '填充方式', onChange, disabled } = this.config;
    return html`<div class="column">
      ${this.heading()}
      <div class="modes" role="group" aria-label=${label}>
        ${[
          ['solid', '纯色'],
          ['gradient', '渐变']
        ].map(
          ([id, title]) =>
            html`<button
              ?disabled=${disabled}
              aria-pressed=${id === value}
              @click=${() => {
                if (value !== id) onChange?.(id);
              }}
            >
              ${title}
            </button>`
        )}
      </div>
    </div>`;
  }
}

const opacityError = '请输入 0–100 的百分比。';

/** Percentage field with optional live number input. onCancel restores the host's preview. */
class Opacity extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host([compact]) .column:has(> .heading) {
        grid-template-columns: max-content minmax(0, 1fr);
        align-items: center;
      }
      :host([compact]) .heading { font-size: inherit; }
      :host([compact]) .error { grid-column: 1 / -1; }
    `
  ];
  text = null;
  error = '';
  willUpdate(changed) {
    const previous = changed.get('config');
    if (previous && (previous.scope !== this.config.scope || previous.value !== this.config.value || this.config.disabled)) {
      this.text = null;
      this.report('');
    }
  }
  commit(input) {
    if (input.value === '' || !input.validity.valid) {
      if (this.config.onCancel) this.cancel(opacityError);
      else {
        this.error = opacityError;
        this.requestUpdate();
      }
      return;
    }
    const n = input.valueAsNumber;
    this.text = null;
    this.report('');
    if (n !== this.config.value) this.config.onChange?.(n);
    else this.config.onPreview?.(n);
    this.requestUpdate();
  }
  cancel(message) {
    this.text = null;
    this.report('');
    this.config.onCancel?.(message);
    this.requestUpdate();
  }
  report(message) {
    if (message === this.error) return;
    this.error = message;
    this.config.onFeedback?.(message);
  }
  render() {
    const { value = 100, label = '不透明度', placeholder = '', disabled, onPreview, onCancel } = this.config;
    const inputLabel = this.config.ariaLabel || label;
    const displayed = this.text ?? value ?? '';
    return html`<div class="column">
      ${this.config.hideLabel ? nothing : this.heading()}
      <div class="row">
        <input
          type="range"
          min="0"
          max="100"
          step="any"
          aria-label=${inputLabel + '滑块'}
          ?disabled=${disabled}
          .value=${live(String(displayed))}
          @input=${(e) => {
            this.text = String(Math.round(e.target.valueAsNumber * 10) / 10);
            e.target.value = this.text;
            onPreview?.(e.target.valueAsNumber);
            this.report('');
            this.requestUpdate();
          }}
          @change=${(e) => this.commit(e.target)}
          @pointercancel=${() => { if (onCancel && this.text !== null) this.cancel(); }}
          @keydown=${(e) => {
            if (e.key === 'Escape' && !e.isComposing && (this.text !== null || this.error)) {
              e.preventDefault();
              e.stopPropagation();
              this.cancel();
            }
          }}
        />
        <input
          type="number"
          required
          style="width:76px"
          min="0"
          max="100"
          step="any"
          aria-label=${inputLabel}
          placeholder=${placeholder}
          ?disabled=${disabled}
          .value=${live(String(displayed))}
          aria-invalid=${Boolean(this.error)}
          aria-description=${this.config.onFeedback && this.error ? this.error : nothing}
          aria-describedby=${!this.config.onFeedback && this.error ? 'opacity-error' : nothing}
          @input=${(e) => {
            this.text = e.target.value;
            if (!onCancel) return;
            const valid = e.target.validity.valid;
            onPreview?.(valid ? e.target.valueAsNumber : value);
            this.report(valid ? '' : opacityError);
            this.requestUpdate();
          }}
          @change=${(e) => this.commit(e.target)}
          @blur=${(e) => { if (onCancel && this.text !== null) this.commit(e.target); }}
          @keydown=${(e) => {
            if (e.key === 'Enter') e.target.blur();
            if (e.key === 'Escape' && !e.isComposing && (this.text !== null || this.error)) {
              e.preventDefault();
              e.stopPropagation();
              this.cancel();
            }
          }}
        />%
      </div>
      ${this.error && !this.config.onFeedback ? html`<small id="opacity-error" role="alert" class="error">${this.error}</small>` : nothing}
    </div>`;
  }
}
register('gpc-fill-mode', FillMode);
register('gpc-opacity', Opacity);
