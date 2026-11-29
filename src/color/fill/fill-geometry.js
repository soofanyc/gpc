import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../../shared.js';

const round = value => Number(value.toFixed(10));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const degrees = gradient => {
  const {x = 0, y = 0, x2 = 1, y2 = 0} = gradient;
  return round((Math.atan2(x2 - x, y - y2) * 180 / Math.PI + 360) % 360);
};

/** Read chart endpoints or a circular radius in the units displayed by the editor. */
export function chartGeometry(paint) {
  if (paint.type === 'linear') return {angle:degrees(paint)};
  const scale = paint.global ? 1 : 100;
  return {radial:{unit:paint.global ? 'px' : '%', center:[paint.x ?? .5, paint.y ?? .5].map(n => round(n * scale)),
    radii:[round((paint.r ?? .5) * scale)]}};
}

/** Update one geometric property in the original chart coordinate system. */
export function changeChartGeometry(paint, field, value) {
  const {type, x = type === 'radial' ? .5 : 0, y = type === 'radial' ? .5 : 0, x2 = 1, y2 = 0, r = .5, ...rest} = paint;
  if (field === 'type') {
    if (type === value) return paint;
    if (value === 'radial') return {...rest,type:value,x:(x+x2)/2,y:(y+y2)/2,r:Math.hypot(x2-x,y2-y)/2};
    return {...rest,type:value,x:x-r,y,x2:x+r,y2:y};
  }
  if (field !== 'angle') return {...paint,[field]:Number(value) / (paint.global ? 1 : 100)};
  const distance = Math.hypot(x2-x,y2-y)/2 || .5;
  const radians = Number(value) * Math.PI/180;
  const dx = distance * Math.sin(radians), dy = -distance * Math.cos(radians);
  return {...paint,x:round((x+x2)/2-dx),y:round((y+y2)/2-dy),x2:round((x+x2)/2+dx),y2:round((y+y2)/2+dy)};
}

class FillGeometry extends PanelControl {
  static styles = [PanelControl.styles, css`
    .column { gap: 7px; }
    .pad { height:58px; position:relative; overflow:hidden; border:1px solid var(--pc-line); border-radius:8px; }
    .paint,button.direction { position:absolute; inset:0; }
    button.direction,button.direction:hover:enabled { width:100%; border:0; padding:0; background:transparent; cursor:crosshair; touch-action:none; }
    button.direction:focus-visible { outline-offset:-3px; }
    .direction span { position:absolute; left:50%; top:50%; width:24px; height:2px; background:white; box-shadow:0 0 2px #0009; transform-origin:left center; }
    .direction span::before,.direction span::after { content:''; position:absolute; top:50%; left:0; width:5px; height:5px; border-radius:50%; transform:translate(-50%,-50%); background:white; box-shadow:0 0 0 1px #0008; }
    .direction span::after { left:100%; width:8px; height:8px; }
    .angle-tag { position:absolute; right:6px; bottom:5px; padding:1px 5px; border-radius:4px; font:500 10px/1.3 ui-monospace,SFMono-Regular,Consolas,monospace;
      background:color-mix(in srgb,var(--pc-bg) 86%,transparent); box-shadow:0 0 0 1px color-mix(in srgb,currentColor 14%,transparent); pointer-events:none; }
    .radial-mark { position:absolute; width:26px; height:26px; border:1.5px dashed #ffffffdd; border-radius:50%;
      box-shadow:0 0 2px #0006; transform:translate(-50%,-50%); pointer-events:none; }
    .radial-mark::after { content:''; position:absolute; left:50%; top:50%; width:6px; height:6px; border-radius:50%;
      background:#fff; box-shadow:0 0 0 1px #0007; transform:translate(-50%,-50%); }
    .linear-row { display:grid; grid-template-columns:minmax(0,1fr) 68px; gap:6px; align-items:center; }
    .linear-row.with-dir { grid-template-columns:minmax(0,1fr) minmax(0,1fr) 66px; }
    .radial-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
    .radial-grid.two-col { grid-template-columns:repeat(2,minmax(0,1fr)); }
    select { width:100%; height:28px; padding:0 6px; font-size:12px; }
    .mini { display:grid; gap:3px; min-width:0; }
    .mini > span { font-size:11px; color:var(--pc-muted); }
    .unit-pill { display:flex; align-items:center; gap:2px; height:28px; padding:0 6px; border:1px solid var(--pc-line); border-radius:6px; background:var(--pc-bg); }
    .unit-pill:focus-within { border-color:var(--pc-accent); }
    .unit-pill input { width:100%; min-width:0; border:0; padding:0; background:transparent; text-align:right; font:12px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace; }
    .unit-pill input:focus { outline:none; }
    .unit-pill span { flex:none; font-size:11px; color:var(--pc-muted); user-select:none; }
    @media (pointer:coarse) {
      select, .unit-pill { min-height:40px; }
      .unit-pill input { min-height:0; font-size:16px; }
    }
  `];
  drag = null;
  /** Release pointer and text edits before the parent removes this geometry. */
  cancelDraft() {
    this.editingInput = null;
    this.finishDrag(false);
    this.requestUpdate();
  }
  disconnectedCallback() { this.finishDrag(false); super.disconnectedCallback(); }
  willUpdate(changed) {
    const old = changed.get('config');
    if (this.drag && old && (old.scope !== this.config.scope || this.config.disabled || this.config.type !== 'linear')) this.finishDrag(false);
  }
  move(event) {
    if (this.drag?.id !== event.pointerId) return;
    const {rect} = this.drag;
    const dx = event.clientX - rect.left - rect.width/2, dy = event.clientY - rect.top - rect.height/2;
    if (Math.hypot(dx,dy) <= 2) return;
    const angle = (Math.round(Math.atan2(dx,-dy)*180/Math.PI) + 360) % 360;
    if (angle === this.drag.angle) return;
    this.drag.angle = angle;
    this.drag.config.onPreviewAngle?.(angle);
    this.requestUpdate();
  }
  startDrag(event) {
    if (event.button !== 0 || this.drag || this.config.disabled) return;
    const button = event.currentTarget;
    button.focus({preventScroll:true});
    button.setPointerCapture(event.pointerId);
    this.drag = {id:event.pointerId, rect:button.getBoundingClientRect(), config:this.config, angle:this.config.angle};
    this.move(event);
    event.preventDefault();
  }
  finishDrag(commit) {
    if (!this.drag) return;
    const {angle,config} = this.drag;
    this.drag = null;
    if (commit && angle !== config.angle) config.onChange?.('angle',angle);
    else config.onCancel?.();
    this.requestUpdate();
  }
  key(event) {
    if (event.key === 'Escape' && this.drag) {
      this.finishDrag(false);
    } else {
      const delta = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
      if (!delta || this.drag) return;
      this.config.onChange?.('angle',((this.config.angle + delta*(event.shiftKey ? 10 : 1)) % 360 + 360) % 360);
    }
    event.preventDefault();
    event.stopPropagation();
  }
  fieldInput(key, label, value, unit, type = 'number', placeholder = '', inline = false) {
    const commit = input => {
      if (this.editingInput !== input || this.config.disabled) return;
      this.editingInput = null;
      if (input.value === '' || !input.validity.valid) { input.value = value ?? ''; return; }
      const next = type === 'number' ? input.valueAsNumber : input.value.trim();
      if (String(value ?? '') !== String(next)) this.config.onChange?.(key,next);
    };
    const pill = html`<div class="unit-pill" title=${label}><input type=${type} step="any"
      min=${key==='r' ? '0' : nothing} aria-label=${label==='角度'?'渐变角度':label}
      placeholder=${placeholder} .value=${live(String(value ?? ''))} ?disabled=${this.config.disabled}
      @input=${e=>{this.editingInput=e.currentTarget;}}
      @change=${e=>commit(e.target)} @keydown=${e=>{
        if(e.key==='Enter') {e.preventDefault();e.target.blur();}
        if(e.key==='Escape') {e.stopPropagation();e.target.value=value ?? '';e.target.blur();}
      }}>${unit ? html`<span>${unit}</span>` : nothing}</div>`;
    if (inline) return pill;
    return html`<div class="mini"><span>${label}</span>${pill}</div>`;
  }
  render() {
    const {type,preview,radial,disabled,angleHint,direction} = this.config;
    const angle = this.drag?.angle ?? this.config.angle;
    const cx = Number(radial?.center?.[0]), cy = Number(radial?.center?.[1]);
    const radialX = radial?.unit === '%' && Number.isFinite(cx) ? clamp(cx, 8, 92) : 50;
    const radialY = radial?.unit === '%' && Number.isFinite(cy) ? clamp(cy, 12, 88) : 50;
    const typeSelect = html`<select aria-label="渐变类型" ?disabled=${disabled} .value=${live(type)}
      @change=${e=>{this.config.onChange?.('type',e.target.value);this.requestUpdate();}}>
      <option value="linear" ?selected=${type==='linear'}>线性渐变</option>
      <option value="radial" ?selected=${type==='radial'}>径向渐变</option></select>`;
    return html`<div class="column"><div class="pad checker"><div class="paint" style=${'background-image:'+(preview || 'none')}></div>
      ${type==='linear' && Number.isFinite(angle) ? html`<button type="button" class="direction" role="slider" aria-label="调整渐变方向"
        aria-valuemin="0" aria-valuemax="360" aria-valuenow=${(angle%360+360)%360} aria-valuetext=${angle+'°'} ?disabled=${disabled}
        @pointerdown=${this.startDrag} @pointermove=${this.move}
        @pointerup=${e=>{if(this.drag?.id===e.pointerId){this.move(e);this.finishDrag(true);}}}
        @pointercancel=${()=>this.finishDrag(false)} @lostpointercapture=${()=>this.finishDrag(false)} @keydown=${this.key}>
        <span style=${'transform:rotate('+(angle-90)+'deg)'}></span></button>
        <span class="angle-tag" aria-hidden="true">${Math.round((angle%360+360)%360)}°</span>` : nothing}
      ${type==='radial' && radial ? html`<span class="radial-mark" aria-hidden="true" style=${`left:${radialX}%;top:${radialY}%`}></span>` : nothing}</div>
      ${type==='linear' ? html`<div class=${direction ? 'linear-row with-dir' : 'linear-row'}>
        ${typeSelect}
        ${direction ? html`<select aria-label="渐变方向" ?disabled=${disabled} .value=${live(direction.value ?? '')}
          @change=${e=>{direction.onChange?.(e.target.value);this.requestUpdate();}}>
          ${!direction.value ? html`<option value="" selected>原方向</option>` : nothing}
          ${direction.options.map(([key,label])=>html`<option value=${key} ?selected=${key===direction.value}>${label}</option>`)}
        </select>` : nothing}
        ${this.fieldInput('angle','角度',angle,'°','number',angleHint,true)}
      </div>` : html`${typeSelect}${radial ? html`<div class=${radial.radii.length===1 ? 'radial-grid' : 'radial-grid two-col'}>
        ${this.fieldInput('x','中心 X',radial.center[0],radial.unit)}${this.fieldInput('y','中心 Y',radial.center[1],radial.unit)}
        ${radial.radii.length===1 ? this.fieldInput('r','半径',radial.radii[0],radial.unit) : html`
          ${this.fieldInput('rx','水平半径',radial.radii[0],'','text','自动')}${this.fieldInput('ry','垂直半径',radial.radii[1],'','text','自动')}`}
      </div>` : nothing}`}</div>`;
  }
}
register('gpc-fill-geometry',FillGeometry);
