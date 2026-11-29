import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, chip, moveItem, register } from '../../shared.js';
import './color-input.js';

/** Edit an ordered array of colors. Index is significant, including for duplicate colors. */
class ColorList extends PanelControl {
  static styles = [PanelControl.styles, css`
    .swatches, .actions { display:flex; flex-wrap:wrap; gap:4px; }
    .swatches button { display:inline-flex; align-items:center; gap:4px; padding:3px 5px; }
  `];
  selected = 0;

  willUpdate(changed) {
    const old = changed.get('config');
    if (old && old.scope !== this.config.scope) this.selected = 0;
  }

  render() {
    const {value = [], label, scope, disabled, onChange, onPreview, onRestore, colorContext} = this.config;
    const index = Math.min(this.selected, value.length - 1);
    const replace = color => value.map((v,i) => i === index ? color : v);
    const select = i => { this.selected = i; this.requestUpdate(); };
    const move = offset => {
      select(index + offset);
      onChange?.(moveItem(value,index,index+offset));
    };
    return html`<div class="column" role="group" aria-label=${label}>
      ${this.heading(false)}
      <div class="swatches" role="group" aria-label="颜色顺序">${value.map((color,i) => html`
        <button type="button" ?disabled=${disabled} aria-label=${'选择第 '+(i+1)+' 个颜色'} aria-pressed=${i===index}
          title=${color} @click=${()=>select(i)}>${chip(color)}${i+1}</button>`)}</div>
      ${index < 0 ? nothing : keyed(index, html`<gpc-color .config=${{
        scope, disabled, label:'第 '+(index+1)+' 个颜色', format:'css', value:value[index], swatches:value, colorContext,
        onChange:color => onChange?.(replace(color)),
        onPreview:onPreview && (color => onPreview(replace(color))),
        onRestore:onRestore ?? (() => onChange?.(value))
      }}></gpc-color>`)}
      <div class="actions">
        <button type="button" ?disabled=${disabled} @click=${()=>{select(value.length); onChange?.([...value, value[index] ?? '#5470c6']);}}>添加颜色</button>
        <button type="button" ?disabled=${disabled || index<=0} @click=${()=>move(-1)}>上移</button>
        <button type="button" ?disabled=${disabled || index<0 || index===value.length-1} @click=${()=>move(1)}>下移</button>
        <button type="button" ?disabled=${disabled || value.length<=1}
          @click=${()=>{select(Math.min(index,value.length-2)); onChange?.(value.filter((_,i)=>i!==index));}}>移除颜色</button>
      </div>
    </div>`;
  }
}
register('gpc-color-list', ColorList);
