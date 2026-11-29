import { css, html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import { PanelControl, register } from '../../shared.js';

/** Render stop positions and alpha identically in the editor and the picker. */
export function rampStrip(stops, preview) {
  return html`<gpc-scale-strip .config=${{
    interpolation:'srgb', colors:stops.map(s => preview?.stop === s ? preview.color : s.color),
    positions:stops.map(s => Number((100 * s.offset).toPrecision(15)))
  }}></gpc-scale-strip>`;
}

/** Draw a low-to-high color strip. Positions are percentages of stops or internal band boundaries. */
class ScaleStrip extends PanelControl {
  static styles = css`
    :host { display:inline-block; width:4em; height:0.8em; border-radius:3px; overflow:hidden; }
    :host([hidden]) { display:none; }
    i { display:block; width:100%; height:100%; }
  `;
  render() {
    const {colors = [], positions = [], mode, label} = this.config;
    const banded = mode === 'bands';
    function edge(i) {
      if (i === 0) return 0;
      if (i === colors.length) return 100;
      return positions.length === colors.length - 1 ? positions[i - 1] : 100 * i / colors.length;
    }
    const stops = colors.map((color, i) => {
      if (banded) return color + ' ' + edge(i) + '% ' + edge(i + 1) + '%';
      return positions.length === colors.length ? color + ' ' + positions[i] + '%' : color;
    });
    const direction = this.config.interpolation === 'srgb' ? 'to right in srgb' : 'to right';
    const paint = colors.length < 2 ? {backgroundColor:colors[0]} :
      {backgroundImage:'linear-gradient(' + direction + ',' + stops.join(',') + ')'};
    return html`<i role=${label ? 'img' : nothing} aria-label=${label || nothing}
      aria-hidden=${label ? nothing : 'true'} style=${styleMap(paint)}></i>`;
  }
}
register('gpc-scale-strip', ScaleStrip);
