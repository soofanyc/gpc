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
                if (value !== id) onChange(id);
              }}
            >
              ${title}
            </button>`
        )}
      </div>
    </div>`;
  }
}

/** Percentage field in the range 0–100. Range input previews while dragging and commits on release. */
class Opacity extends PanelControl {
  text = null;
  error = '';
  willUpdate(changed) {
    const previous = changed.get('config');
    if (previous && previous.value !== this.config.value) {
      this.text = null;
      this.error = '';
    }
  }
  commit(input) {
    if (input.value === '' || !input.validity.valid) {
      this.error = '请输入 0 至 100 之间的数值。';
      this.requestUpdate();
      return;
    }
    const n = input.valueAsNumber;
    this.text = null;
    this.error = '';
    if (n !== this.config.value) this.config.onChange(n);
    else this.config.onPreview?.(this.config.value);
    this.requestUpdate();
  }
  render() {
    const { value = 100, label = '不透明度', disabled, onPreview } = this.config;
    return html`<div class="column">
      ${this.config.hideLabel ? nothing : this.heading()}
      <div class="row">
        <input
          type="range"
          min="0"
          max="100"
          step="any"
          aria-label=${label + '滑块'}
          ?disabled=${disabled}
          .value=${live(String(this.text ?? value))}
          @input=${(e) => {
            this.text = String(Math.round(e.target.valueAsNumber * 10) / 10);
            e.target.value = this.text;
            this.error = '';
            onPreview?.(e.target.valueAsNumber);
            this.requestUpdate();
          }}
          @change=${(e) => this.commit(e.target)}
        />
        <input
          type="number"
          required
          style="width:76px"
          min="0"
          max="100"
          step="any"
          aria-label=${label}
          ?disabled=${disabled}
          .value=${live(String(this.text ?? value))}
          aria-invalid=${Boolean(this.error)}
          @input=${(e) => {
            this.text = e.target.value;
          }}
          @change=${(e) => this.commit(e.target)}
          @keydown=${(e) => {
            if (e.key === 'Enter') e.target.blur();
            if (e.key === 'Escape') {
              this.text = null;
              this.error = '';
              this.requestUpdate();
            }
          }}
        />%
      </div>
      ${this.error ? html`<small role="alert" class="error">${this.error}</small>` : nothing}
    </div>`;
  }
}
register('gpc-fill-mode', FillMode);
register('gpc-opacity', Opacity);
