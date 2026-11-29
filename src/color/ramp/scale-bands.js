import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../../shared.js';
import '../basic/color-input.js';

/** Display a host's band ranges and counts. Each row edits its own color through gpc-color. */
class ScaleBands extends PanelControl {
  static styles = [PanelControl.styles, css`
    table { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; }
    th, td { padding:4px 3px; border-bottom:1px solid var(--pc-line); text-align:start; }
    th { font-size:0.88em; font-weight:500; color:var(--pc-muted); }
    tbody th { white-space:nowrap; color:inherit; }
    .band { display:flex; align-items:center; gap:4px; }
    gpc-color { flex:none; width:32px; }
    .range { width:100%; overflow-wrap:anywhere; }
    .count, .actions { white-space:nowrap; text-align:end; }
    ::slotted([slot^='boundary-']) { width:100%; min-width:0; }
  `];
  render() {
    const {label, rows = [], rangeLabel = '区间', countLabel, actions, target} = this.config;
    const swatches = rows.map(row => row.color.value);
    return keyed(target, html`<table aria-label=${label}>
      <thead><tr><th scope="col">颜色 / 档</th><th scope="col">${rangeLabel}</th>
        ${countLabel ? html`<th scope="col" class="count">${countLabel}</th>` : nothing}
        ${actions ? html`<th scope="col" class="actions">操作</th>` : nothing}
      </tr></thead>
      <tbody>${rows.map(({color, range, count}, index) => html`<tr>
        <th scope="row"><div class="band"><gpc-color .config=${{
          label:'第 ' + (index + 1) + ' 档颜色', format:'hex', swatches, ...color, swatchOnly:true
        }}></gpc-color><span>${index + 1} 档</span></div></th>
        <td class="range"><span data-band-range>${range}</span><slot name=${'boundary-' + index}></slot></td>
        ${countLabel ? html`<td class="count" data-count>${count}</td>` : nothing}
        ${actions ? html`<td class="actions"><slot name=${'actions-' + index}></slot></td>` : nothing}
      </tr>`)}</tbody></table>`);
  }
}
register('gpc-scale-bands', ScaleBands);
