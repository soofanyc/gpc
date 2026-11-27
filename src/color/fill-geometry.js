import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';

const round = value => Number(value.toFixed(10));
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
    .pad { height:77px; position:relative; overflow:hidden; border:1px solid var(--pc-line); border-radius:6px; }
    .paint,button.direction { position:absolute; inset:0; }
    button.direction,button.direction:hover:enabled { width:100%; border:0; padding:0; background:transparent; cursor:crosshair; touch-action:none; }
    button.direction:focus-visible { outline-offset:-3px; }
    .direction span { position:absolute; left:50%; top:50%; width:28px; height:2px; background:white; box-shadow:0 0 1px 1px #0007; transform-origin:left center; }
    .direction span::before,.direction span::after { content:''; position:absolute; top:50%; left:0; width:4px; height:4px; border-radius:50%; transform:translate(-50%,-50%); background:white; box-shadow:0 0 0 1px #0007; }
    .direction span::after { left:100%; width:7px; height:7px; }
    .fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; }
    label { display:grid; min-width:0; gap:3px; color:var(--pc-muted); }
    input,select { width:100%; }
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
  input(key, label, value, unit, type = 'number', placeholder = '') {
    const commit = input => {
      if (this.editingInput !== input || this.config.disabled) return;
      this.editingInput = null;
      if (input.value === '' || !input.validity.valid) { input.value = value ?? ''; return; }
      const next = type === 'number' ? input.valueAsNumber : input.value.trim();
      if (String(value ?? '') !== String(next)) this.config.onChange?.(key,next);
    };
    return html`<label>${label}${unit ? ' ('+unit+')' : ''}<input type=${type} step="any"
      min=${key==='r' ? '0' : nothing} aria-label=${label==='角度'?'渐变角度':label}
      placeholder=${placeholder} .value=${live(String(value ?? ''))} ?disabled=${this.config.disabled}
      @input=${e=>{this.editingInput=e.currentTarget;}}
      @change=${e=>commit(e.target)} @keydown=${e=>{
        if(e.key==='Enter') {e.preventDefault();e.target.blur();}
        if(e.key==='Escape') {e.stopPropagation();e.target.value=value ?? '';e.target.blur();}
      }}></label>`;
  }
  render() {
    const {type,preview,radial,disabled,angleHint} = this.config;
    const angle = this.drag?.angle ?? this.config.angle;
    return html`<div class="column"><div class="pad checker"><div class="paint" style=${'background-image:'+(preview || 'none')}></div>
      ${type==='linear' && Number.isFinite(angle) ? html`<button type="button" class="direction" role="slider" aria-label="调整渐变方向"
        aria-valuemin="0" aria-valuemax="360" aria-valuenow=${(angle%360+360)%360} aria-valuetext=${angle+'°'} ?disabled=${disabled}
        @pointerdown=${this.startDrag} @pointermove=${this.move}
        @pointerup=${e=>{if(this.drag?.id===e.pointerId){this.move(e);this.finishDrag(true);}}}
        @pointercancel=${()=>this.finishDrag(false)} @lostpointercapture=${()=>this.finishDrag(false)} @keydown=${this.key}>
        <span style=${'transform:rotate('+(angle-90)+'deg)'}></span></button>` : nothing}</div>
      <div class="fields"><label>类型<select aria-label="渐变类型" ?disabled=${disabled} .value=${live(type)} @change=${e=>{this.config.onChange?.('type',e.target.value);this.requestUpdate();}}>
        <option value="linear" ?selected=${type==='linear'}>线性渐变</option><option value="radial" ?selected=${type==='radial'}>径向渐变</option></select></label>
        ${type==='linear' ? this.input('angle','角度',angle,'°','number',angleHint) : nothing}</div>
      ${type==='radial' && radial ? html`<div class="fields">
        ${this.input('x','中心 X',radial.center[0],radial.unit)}${this.input('y','中心 Y',radial.center[1],radial.unit)}
        ${radial.radii.length===1 ? this.input('r','半径',radial.radii[0],radial.unit) : html`
          ${this.input('rx','水平半径',radial.radii[0],'','text','自动')}${this.input('ry','垂直半径',radial.radii[1],'','text','自动')}`}
      </div>` : nothing}</div>`;
  }
}
register('gpc-fill-geometry',FillGeometry);
