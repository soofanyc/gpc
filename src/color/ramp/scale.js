import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../../shared.js';
import '../basic/scale-strip.js';

/** Choose colors for either a continuous or a banded scale without changing the host's breaks. */
class ScaleRamp extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .choices { display: grid; gap: 4px; }
      .ramp { text-align: start; gap: 10px; }
      gpc-scale-strip { width:66px; height:15px; flex:none; }
      :host([compact]) .choices { grid-template-columns:repeat(auto-fit,minmax(65px,1fr)); }
      :host([compact]) .ramp { display:grid; gap:3px; font-size:0.92em; padding:4px; }
      :host([compact]) .ramp gpc-scale-strip { width:100%; height:8px; }
    `
  ];
  render() {
    const { label, value = [], presets = [], mode, positions, disabled, onChange } = this.config;
    const selected = presets.find(({ colors }) => colors.length === value.length &&
      colors.every((color, i) => color.toLowerCase() === String(value[i]).toLowerCase()));
    const strip = colors => html`<gpc-scale-strip .config=${{colors, mode, positions}}></gpc-scale-strip>`;
    return html`<div class="column">
      ${!this.hasAttribute('compact') || this.config.onReset ? this.heading() : nothing}
      <div class="choices" role="group" aria-label=${label}>
        ${presets.map((preset) => html`<button type="button" class="row ramp" ?disabled=${disabled} aria-pressed=${preset === selected}
          @click=${() => onChange?.([...preset.colors], preset.id)}>
          ${strip(preset.colors)}<span class="fill">${preset.label}</span>
          ${preset === selected ? html`<span aria-hidden="true">✓</span>` : nothing}
        </button>`)}
      </div>
      ${!selected && value.length ? html`<div class="row">${strip(value)}当前色带</div>` : nothing}
    </div>`;
  }
}
register('gpc-scale-ramp', ScaleRamp);

/** Continuous scale. With no color presets the host's original ramp is shown read-only. */
class ColorScale extends PanelControl {
  draft = null;
  invalid = '';
  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled ||
        previous.value?.min !== next.value?.min || previous.value?.max !== next.value?.max) {
      this.cancelDraft();
    }
  }
  /** Drop uncommitted bounds before switching or resetting the scale. */
  cancelDraft() {
    if (!this.draft && !this.invalid) return;
    this.draft = null;
    this.invalid = '';
    this.requestUpdate();
  }
  commitBound(key, input) {
    if (this.draft?.key !== key) return;
    const { value, onChange } = this.config;
    const n = input.valueAsNumber;
    if (!Number.isFinite(n) || (key === 'min' ? n >= value.max : n <= value.min)) {
      this.invalid = key;
      this.requestUpdate();
      return;
    }
    this.invalid = '';
    this.draft = null;
    if (n !== value[key]) onChange?.({ ...value, [key]: n }, key);
    this.requestUpdate();
  }
  bound(key, label) {
    const { value, disabled } = this.config;
    return html`<label class="column fill"
      >${label}<input
        type="number"
        aria-label=${label}
        step="any"
        ?disabled=${disabled}
        .value=${live(this.draft?.key === key ? this.draft.text : String(value[key]))}
        aria-invalid=${this.invalid === key}
        @input=${(e) => {
          this.draft = { key, text: e.target.value };
          this.invalid = '';
          this.requestUpdate();
        }}
        @change=${(e) => this.commitBound(key, e.target)}
        @blur=${(e) => this.commitBound(key, e.target)}
        @keydown=${(e) => {
          if (e.key === 'Enter') e.target.blur();
          if (e.key === 'Escape' && !e.isComposing && (this.draft?.key === key || this.invalid === key)) {
            e.preventDefault();
            e.stopPropagation();
            this.draft = null;
            this.invalid = '';
            this.requestUpdate();
          }
        }}
    /></label>`;
  }
  render() {
    const { value, presets, disabled, onChange } = this.config;
    if (!value) return nothing;
    return html`<div class="column">
      ${this.heading()}
      ${presets?.length
        ? html`<gpc-scale-ramp
            .config=${{
              label: '色阶配色',
              value: value.colors,
              presets,
              disabled,
              onChange: (colors) => onChange?.({ ...value, colors }, 'colors')
            }}
          ></gpc-scale-ramp>`
        : html`<div class="row">
            <gpc-scale-strip .config=${{colors:value.colors}}></gpc-scale-strip>原图色组
          </div>`}
      <div class="row">${this.bound('min', '最小值')}${this.bound('max', '最大值')}</div>
      ${this.invalid
        ? html`<small role="alert" class="error">请输入有效范围，最小值必须小于最大值。</small>`
        : nothing}
      <label class="row"
        ><input
          type="checkbox"
          ?disabled=${disabled}
          .checked=${live(Boolean(value.show))}
          @change=${(e) => {
            onChange?.({ ...value, show: e.target.checked }, 'show');
            this.requestUpdate();
          }}
        />显示色尺</label
      >
    </div>`;
  }
}
register('gpc-color-scale', ColorScale);
