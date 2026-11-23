import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';
import './palette.js';

/** Continuous scale. With no color presets the host's original ramp is shown read-only. */
class ColorScale extends PanelControl {
  draft = null;
  invalid = '';
  willUpdate(changed) {
    const previous = changed.get('config');
    const next = this.config.value;
    if (previous && (previous.value?.min !== next?.min || previous.value?.max !== next?.max)) {
      this.draft = null;
      this.invalid = '';
    }
  }
  bound(key, label) {
    const { value, onChange } = this.config;
    return html`<label class="column fill"
      >${label}<input
        type="number"
        aria-label=${label}
        step="any"
        .value=${live(this.draft?.key === key ? this.draft.text : String(value[key]))}
        aria-invalid=${this.invalid === key}
        @input=${(e) => {
          this.draft = { key, text: e.target.value };
          this.invalid = '';
          this.requestUpdate();
        }}
        @change=${(e) => {
          const n = e.target.valueAsNumber;
          if (!Number.isFinite(n) || (key === 'min' ? n >= value.max : n <= value.min)) {
            this.invalid = key;
            this.requestUpdate();
            return;
          }
          this.invalid = '';
          this.draft = null;
          if (n !== value[key]) onChange({ ...value, [key]: n }, key);
          this.requestUpdate();
        }}
        @keydown=${(e) => {
          if (e.key === 'Enter') e.target.blur();
          if (e.key === 'Escape') {
            this.draft = null;
            this.invalid = '';
            this.requestUpdate();
          }
        }}
    /></label>`;
  }
  render() {
    const { value, presets, onChange } = this.config;
    if (!value) return nothing;
    return html`<div class="column">
      ${this.heading()}
      ${presets?.length
        ? html`<gpc-palette
            .config=${{
              label: '色阶配色',
              value: value.colors,
              presets,
              ramp: true,
              onChange: (colors) => onChange({ ...value, colors }, 'colors')
            }}
          ></gpc-palette>`
        : html`<div class="row">
            <i
              style=${'width:80px;height:12px;border-radius:3px;background:linear-gradient(to right,' +
              value.colors.join(',') +
              ')'}
            ></i
            >原图色组
          </div>`}
      <div class="row">${this.bound('min', '最小值')}${this.bound('max', '最大值')}</div>
      ${this.invalid
        ? html`<small role="alert" class="error">请输入有效范围，最小值必须小于最大值。</small>`
        : nothing}
      <label class="row"
        ><input
          type="checkbox"
          .checked=${value.show}
          @change=${(e) => onChange({ ...value, show: e.target.checked }, 'show')}
        />显示色尺</label
      >
    </div>`;
  }
}
register('gpc-color-scale', ColorScale);
