import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../shared.js';
import { readColor, withAlpha } from '../color/shared/value.js';
import './typed.js';
import '../color/basic/color-input.js';
import '../color/basic/basic.js';

export const strokeLineTypes = [
  {value: 'solid', label: '实线'}, {value: 'dashed', label: '虚线'}, {value: 'dotted', label: '点线'}
];

/** Width, line pattern and color editor. Each field keeps its host's preview and commit callbacks. */
class Stroke extends PanelControl {
  static properties = { alphaOpen: { state: true } };
  static styles = [PanelControl.styles, css`
    .group { display:grid; gap:8px; }
    .property { display:grid; grid-template-columns:minmax(54px, 0.36fr) minmax(0, 1fr); align-items:center; gap:6px 8px; }
    .property:hover, .property:focus-within { --gpc-reset-reveal:1; }
    .label, .value, .edge { display:flex; align-items:center; gap:3px; min-width:0; }
    .label > gpc-reset { margin-inline-start:-4px; }
    .label { color:var(--pc-muted); font-size:12px; }
    .value > gpc-color:not([data-swatch]), .edge > gpc-typed-value { flex:1; }
    .edges { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:5px; grid-column:1/-1; }
    .edges input { width:100%; min-width:0; }
    .edges.single { grid-column:auto; grid-template-columns:minmax(0,1fr); }
    .edges small { color:var(--pc-muted); }
    .edge input { width:100%; }
    .tools { justify-self:end; }
    .width:has(slot[name=width-tools]) { grid-template-columns:minmax(38px,auto) minmax(0,1fr) auto; }
    .width .tools { grid-column:3; grid-row:1; }
    .width > .edges.single { grid-column:2; grid-row:1; }
    .extra, .opacity { grid-column:1/-1; min-width:0; }
    .alpha {
      flex:none; min-width:48px; min-height:30px; padding:0 8px;
      border:1px solid var(--pc-line); border-radius:6px; background:var(--pc-soft);
      font:12px/1 ui-monospace, SFMono-Regular, Consolas, monospace;
      font-variant-numeric:tabular-nums; white-space:nowrap; color:inherit;
    }
    .alpha:hover:enabled { border-color:color-mix(in srgb, var(--pc-line) 75%, currentColor 25%); background:var(--pc-tint); }
    .alpha[aria-expanded='true'] { border-color:var(--pc-accent); background:var(--pc-tint); color:var(--pc-accent); }
    ::slotted([slot=color-value]) { flex:1; min-width:0; width:0; }
  `];
  configChanged(old, next) {
    const switched = old.target !== next.target;
    if (switched || next.width?.disabled) this.cancelChildDrafts('gpc-number, gpc-typed-value');
    if (switched || next.color?.disabled) this.cancelChildDrafts('gpc-color');
    if (switched || !next.opacity || next.opacity.disabled) {
      this.cancelChildDrafts('gpc-opacity');
      this.alphaOpen = false;
    }
  }
  /** Move focus from a host's box diagram to one of its editable edge widths. */
  async focusWidth(property) {
    await this.updateComplete;
    const input = [...this.renderRoot.querySelectorAll('.edge input')].find(el => el.dataset.property === property);
    if (input) {
      await input.parentElement.updateComplete;
      if (!input.disabled) input.focus();
    }
  }
  label(name, text, field) {
    return html`<div class="label">${field.onReset ? html`<gpc-reset for=${name} .config=${{label:field.label || text, ariaLabel:field.resetAriaLabel, onReset:field.onReset, disabled:field.disabled}}></gpc-reset>` : nothing}<span>${text}</span>${field.info ? html`<gpc-info-hint .config=${field.info}></gpc-info-hint>` : nothing}<slot name=${name + '-tools'}></slot></div>`;
  }
  width(field) {
    if (!field.edges) return html`<div class="property">${this.label('width', field.label || '线宽', field)}
      <gpc-number id="width" compact .config=${{label:'线宽', unit:'px', min:0, ...field}}></gpc-number></div>`;
    const single = field.edges.length === 1;
    return html`<div class="property width"><span class="label">线宽</span><span class="tools"><slot name="width-tools"></slot></span>
      <div class=${'edges' + (single ? ' single' : '')}>${field.edges.map(edge => html`<div>
        ${single ? nothing : html`<small>${edge.side}</small>`}
        <div class="edge"><gpc-typed-value compact .config=${edge}><input type="text" aria-label=${edge.label}
          data-property=${edge.property} aria-describedby=${edge.error ? 'error-' + edge.property : nothing} spellcheck="false"></gpc-typed-value>
          <slot name=${edge.property}></slot></div>
        ${edge.error ? html`<gpc-feedback id=${'error-' + edge.property} .config=${{kind:'error',text:edge.error}}></gpc-feedback>` : nothing}
      </div>`)}</div></div>`;
  }
  render() {
    const { width, line, color, opacity, target } = this.config;
    if (!width || !line || !color) return nothing;
    const label = color.label || '颜色';
    const parsed = opacity ? readColor(color.value, 'css', this) : null;
    const previewFill = color.previewFill || (parsed && opacity?.value != null ? withAlpha(parsed, opacity.value) : undefined);
    const opacityConfig = opacity ? {
      ...opacity,
      hideLabel: true,
      color: opacity.color || parsed?.hex
    } : null;
    return keyed(target, html`<div class="group">
      ${this.width(width)}
      <div class="property">${this.label('line','线型',line)}
        <gpc-select id="line" compact .config=${{label:'线型', options:strokeLineTypes, lineSample:true, ...line}}></gpc-select>
        <slot class="extra" name="line-note"></slot></div>
      <div class="property">${this.label('color','颜色',color)}<div class="value">
        <gpc-color id="color" compact ?data-swatch=${color.swatchOnly}
          .config=${{label, format:'css', hideOpacity:Boolean(opacity), previewFill, ...color}}></gpc-color>
        <slot name="color-value"></slot>
        ${opacity ? html`<button class="alpha" type="button" title="调节透明度" aria-expanded=${Boolean(this.alphaOpen)}
          ?disabled=${opacity.disabled}
          aria-label=${(opacity.ariaLabel || label + '透明度') + ' ' + (opacity.value == null ? '混合值' : opacity.value + '%')}
          @click=${() => { this.alphaOpen = !this.alphaOpen; }}>${opacity.value == null ? '—' : opacity.value + '%'}</button>` : nothing}
      </div>${opacityConfig && this.alphaOpen ? html`<gpc-opacity class="opacity" .config=${opacityConfig}></gpc-opacity>` : nothing}
        <slot class="extra" name="color-note"></slot></div>
    </div>`);
  }
}
register('gpc-stroke', Stroke);
