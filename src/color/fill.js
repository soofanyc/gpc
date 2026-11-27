import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { PanelControl, chip, register, releasePreview } from '../shared.js';
import { readColor, withAlpha } from './value.js';
import './basic.js';
import './gradient-stops.js';
import { chartGeometry, changeChartGeometry } from './fill-geometry.js';

const directions = {
  down: ['从上到下', 0, 0, 0, 1], right: ['从左到右', 0, 0, 1, 0],
  up: ['从下到上', 0, 1, 0, 0], left: ['从右到左', 1, 0, 0, 0]
};
const coords = ['x','y','x2','y2'];
const linearDefaults = {x:0, y:0, x2:1, y2:0};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const modeOf = color => typeof color === 'string' ? 'solid' : 'gradient';
const activeColor = (state, base) => state.paint?.[state.paint.mode] ?? base;

/** Return a CSS swatch for a native solid, linear or radial paint, or undefined for other paints. */
export function fillPreview(color) {
  if (typeof color === 'string') return color;
  if (!['linear','radial'].includes(color?.type) || !Array.isArray(color.colorStops) || !color.colorStops.length) return;
  if (color.colorStops.length === 1) return color.colorStops[0].color;
  const stops = color.colorStops.map(s => s.color + ' ' + s.offset * 100 + '%').join(',');
  if (color.type === 'radial') {
    const unit = n => color.global ? n + 'px' : n * 100 + '%';
    const radius = unit(color.r ?? .5);
    return 'radial-gradient(ellipse ' + radius + ' ' + radius + ' at ' + unit(color.x ?? .5) + ' ' + unit(color.y ?? .5) + ',' + stops + ')';
  }
  const {x, y, x2, y2} = {...linearDefaults, ...color};
  const degrees = Math.atan2(x2 - x, y - y2) * 180 / Math.PI;
  return 'linear-gradient(' + degrees + 'deg,' + stops + ')';
}

/** Controlled fill editor. The host supplies the inherited paint and percent opacity.
 * onPreview receives temporary overrides (no argument restores the committed chart).
 * onChange receives applied overrides. With immediate:true, each completed edit is applied directly.
 * For a host-owned transaction, config.fields embeds the active paint fields directly. See docs/controls.md.
 */
class Fill extends PanelControl {
  static styles = [PanelControl.styles, css`
    :host { grid-column: 1 / -1; }
    .editor { padding: 9px; background: var(--pc-soft); border: 1px solid var(--pc-line); border-radius: 7px; }
    .opener { display: flex; align-items: center; gap: 7px; flex: 1; text-align: start; border: 0; background: transparent; padding: 3px 0; }
    .opener .chip { width: 33px; height: 16px; }
    .opener.compact { padding:7px 8px 7px 12px; border:1px solid var(--pc-line); border-radius:6px; }
    .opener.compact strong { margin-inline-end:auto; font-weight:normal; }
    .opener.compact small { color:var(--pc-muted); }
    .modes > :first-child { flex: 1; }
    .modes select { max-width: 45%; }
    .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .compare button { display: grid; gap: 3px; text-align: start; font-size: .9em; }
    .strip { height: 9px; border-radius: 3px; overflow: hidden; }
    .strip i { display: block; height: 100%; }
    .actions { justify-content: end; }
    .solid-row { display:flex; align-items:center; gap:6px; }
    .solid-row gpc-color { flex:1; }
    .solid-row:has(slot[name=value]) gpc-color { flex:none; }
    ::slotted([slot=value]) { flex:1; min-width:0; }
    .alpha-disclosure { padding:4px 6px; font-variant-numeric:tabular-nums; }

    .apply { background: var(--pc-accent); color: var(--pc-bg); }
    .level { border-top: 1px solid var(--pc-line); padding-top: 7px; }
    .muted { color: var(--pc-muted); font-size: .88em; }
  `];
  draft = null;
  expanded = false;
  comparing = false;
  alphaOpen = false;
  editorKey = 0;
  invalid = false;
  get state() { return this.draft ?? this.config.value ?? {}; }
  get color() { return activeColor(this.state, this.config.baseColor); }

  configChanged(old, next) {
    const fields = next.fields;
    const switched = old.scope !== next.scope;
    const disabled = next.disabled || fields?.disabled;
    if (switched) this.editorKey++;
    if (switched || disabled || fields?.opacity?.disabled) this.alphaOpen = false;
    if (next.disabled) this.expanded = false;
    if (switched || next.disabled || !same(old.value, next.value) ||
        !same(old.baseColor, next.baseColor) || old.baseOpacity !== next.baseOpacity) {
      this.draft = null;
      this.comparing = false;
      releasePreview(this);
    }
    const closeFields = switched || disabled || old.fields?.type !== fields?.type;
    if (closeFields || fields?.color?.disabled) this.cancelChildDrafts('gpc-color');
    if (closeFields || fields?.opacity?.disabled) this.cancelChildDrafts('gpc-opacity');
    if (closeFields || fields?.stops?.disabled) this.cancelChildDrafts('gpc-gradient-stops');
    if (closeFields) this.cancelChildDrafts('gpc-fill-geometry');
  }
  disconnectedCallback() {
    this.draft = null;
    this.comparing = false;
    releasePreview(this);
    super.disconnectedCallback();
  }
  showPreview(value) {
    this.previewOwner = this.config.onPreview;
    this.previewOwner?.(value);
  }
  resetPreview(recreateFields = true) {
    if (recreateFields) this.editorKey++;
    this.draft = null;
    this.comparing = false;
    releasePreview(this);
    this.requestUpdate();
  }
  hasError(root = this.renderRoot) {
    if (root.querySelector('input:invalid, input[aria-invalid="true"]')) return true;
    return [...root.querySelectorAll('gpc-color, gpc-opacity, gpc-gradient-stops, gpc-fill-geometry')].some(
      child => child.shadowRoot && this.hasError(child.shadowRoot)
    );
  }
  updated() {
    this.reflectValidity();
  }
  reflectValidity() {
    // Inspect the active fields after nested controls finish updating.
    queueMicrotask(() => {
      const invalid = this.hasError();
      if (this.invalid !== invalid) {
        this.invalid = invalid;
        this.requestUpdate();
      }
    });
  }
  owns(owner) {
    return owner.scope === this.config.scope && !this.config.disabled;
  }
  edit(patch, preview = false, owner = this.config) {
    if (!this.owns(owner)) return;
    const next = { ...this.state, ...patch };
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    this.comparing = false;
    if (this.config.immediate) {
      const changed = !same(next, this.config.value ?? {});
      if (preview && changed) this.showPreview(next);
      else {
        releasePreview(this);
        if (!preview && changed) this.config.onChange?.(next);
      }
      return;
    }
    if (!preview) {
      this.draft = same(next, this.config.value ?? {}) ? null : next;
      this.requestUpdate();
      if (!this.draft) { releasePreview(this); return; }
    }
    this.showPreview(next);
  }
  changeColor(color, preview = false, owner = this.config) {
    const mode = modeOf(color);
    this.edit({ paint: {...this.state.paint, mode, [mode]:color} },preview,owner);
  }
  switchMode(mode) {
    const current = this.color, oldMode = modeOf(current), base = this.config.baseColor;
    const paint = { ...this.state.paint, [oldMode]:current, mode };
    if (!paint[mode]) {
      if (modeOf(base) === mode) paint[mode] = base;
      else if (mode === 'solid') {
        const index = this.renderRoot.querySelector('gpc-gradient-stops')?.index ?? 0;
        paint.solid = current.colorStops[index]?.color ?? current.colorStops[0].color;
      } else {
        paint.gradient = {type:'linear', x:0,y:0,x2:0,y2:1,
          colorStops:[{offset:0,color:current},{offset:1,color:current}]};
      }
    }
    this.edit({paint});
  }
  compare(original) {
    this.comparing = original;
    this.showPreview(original ? {} : this.state);
    this.requestUpdate();
  }
  comparison(color, opacity, original) {
    return html`<button type="button" aria-pressed=${this.comparing === original} @click=${() => this.compare(original)}>
      ${original ? '画法原值' : '当前填充'}
      <span class="strip checker"><i style=${'background:' + fillPreview(color) + ';opacity:' + opacity/100}></i></span>
    </button>`;
  }
  chartFields(color) {
    const openingPaint = this.state.paint;
    const mode = modeOf(color);
    const owner = this.config, {disabled} = owner;
    // Esc restores inheritance as well as the displayed color. Keep any other edits made since opening.
    const restore = reverted => {
      const paint = {...this.state.paint, mode, [mode]:reverted};
      const opening = {...openingPaint, mode, [mode]:color};
      this.edit({paint:same(paint, opening) ? openingPaint : paint}, false, owner);
    };
    if (typeof color !== 'string') {
      const change = (field,value,preview = false) => this.changeColor(changeChartGeometry(color,field,value),preview,owner);
      return {type:color.type,preview:fillPreview(color),disabled,...chartGeometry(color),
        onChange:change, onPreviewAngle:value=>change('angle',value,true),
        onCancel:()=>{ if (this.owns(owner)) this.draft ? this.showPreview(this.draft) : releasePreview(this); },
        stops:{value:color.colorStops,minStops:1,format:'hex',disabled,
          onRestoreColor:(index, original) => {
            if (!this.owns(owner)) return;
            const gradient = this.color;
            const colorStops = gradient.colorStops.map((stop, i) => i === index ? {...stop,color:original} : stop);
            restore({...gradient,colorStops});
          },
          onChange:colorStops=>this.changeColor({...color,colorStops},false,owner),
          onPreview:colorStops=>this.changeColor({...color,colorStops},true,owner)}};
    }
    const parsed = readColor(color,'css',this);
    if (!parsed) return;
    const rgb = (hex,preview) => {
      if (!this.owns(owner)) return;
      if (this.config.immediate && preview && hex === parsed.hex) releasePreview(this);
      else this.changeColor(withAlpha({hex,value:hex},parsed.alpha),preview);
    };
    return {type:'solid',color:{label:'纯色颜色',value:parsed.hex,disabled,onRestore:()=>restore(color),onChange:c=>rgb(c,false),onPreview:c=>rgb(c,true)},
      opacity:{label:'单色不透明度',value:parsed.alpha,disabled,onChange:n=>this.changeColor(withAlpha(parsed,n),false,owner),
        onPreview:n=>this.changeColor(withAlpha(parsed,n),true,owner)}};
  }
  paintFields(fields) {
    if (!fields) return nothing;
    const compact = this.hasAttribute('compact');
    const disabled = Boolean(this.config.disabled || fields.disabled);
    if (fields.type === 'solid') {
      const {color,opacity,collapseOpacity} = fields;
      const colorConfig = disabled && !color.disabled ? {...color, disabled:true} : color;
      const opacityConfig = disabled && opacity && !opacity.disabled ? {...opacity, disabled:true} : opacity;
      return html`<div class="column"><div class="solid-row"><gpc-color .config=${colorConfig}></gpc-color>
        ${color.swatchOnly ? html`<slot name="value"></slot>` : nothing}
        ${collapseOpacity ? html`<button type="button" class="alpha-disclosure" aria-expanded=${this.alphaOpen}
          ?disabled=${Boolean(disabled || opacity?.disabled)}
          aria-label=${opacity.ariaLabel+' '+collapseOpacity} @click=${()=>{this.alphaOpen=!this.alphaOpen;this.requestUpdate();}}>${collapseOpacity}</button>` : nothing}
      </div>${!collapseOpacity || this.alphaOpen ? html`<gpc-opacity ?compact=${compact} .config=${opacityConfig}></gpc-opacity>` : nothing}</div>`;
    }
    const geometryConfig = disabled && !fields.disabled ? {...fields, disabled:true} : fields;
    const stopsConfig = disabled && fields.stops && !fields.stops.disabled ? {...fields.stops, disabled:true} : fields.stops;
    return html`<div class="column"><gpc-fill-geometry .config=${geometryConfig}></gpc-fill-geometry>
      ${fields.stops ? html`<gpc-gradient-stops ?compact=${compact} .config=${stopsConfig}></gpc-gradient-stops>` : nothing}</div>`;
  }
  direction(g) {
    if (g.type !== 'linear' || g.global) return nothing;
    const selected = Object.keys(directions).find(k => coords.every((p,i) => (g[p] ?? linearDefaults[p]) === directions[k][i+1]));
    return html`<select aria-label="渐变方向" ?disabled=${this.config.disabled} .value=${live(selected ?? '')} @change=${e=>{
      const [,x,y,x2,y2] = directions[e.target.value];
      this.changeColor({...g,x,y,x2,y2});
      this.requestUpdate();
    }}>
      ${!selected ? html`<option value="" selected>原方向</option>` : nothing}
      ${Object.entries(directions).map(([key,[label]])=>html`<option value=${key} ?selected=${key===selected}>${label}</option>`)}
    </select>`;
  }
  render() {
    if (this.config.fields) return keyed(this.editorKey,this.paintFields(this.config.fields));
    if (!this.config.baseColor) return nothing;
    const owner = this.config;
    const { value = {}, label = '填充颜色', groupLabel = label, baseColor, baseOpacity = 100, compact, disabled } = owner;
    const state = this.state, color = this.color, mode = modeOf(color);
    const opacity = state.opacity ?? baseOpacity;
    const dirty = !same(state.paint, value.paint) || state.opacity !== value.opacity;
    const invalid = this.invalid;
    return keyed(this.editorKey, html`<div class="column" role="group" aria-label=${groupLabel} @input=${this.reflectValidity}
      @focusout=${this.reflectValidity} @keyup=${this.reflectValidity}>
      <div class="row">
        <button class=${compact ? 'opener compact' : 'opener'} type="button" aria-label=${'编辑'+label} aria-expanded=${this.expanded} ?disabled=${disabled} @click=${()=>{
          // Collapsing removes the inputs. Keep the focused disclosure button.
          if (compact && this.expanded) this.resetPreview(false);
          this.expanded=!this.expanded;
          this.requestUpdate();
        }}>${compact ? html`<strong>${label}</strong>${chip(fillPreview(color))}<small>${
          mode==='solid' ? '纯色' : color.type==='radial' ? '径向渐变' : '线性渐变'}</small>` :
          html`${chip(fillPreview(color))}<strong>${label}</strong>`} ${this.expanded?'▾':'▸'}</button>
        ${compact ? nothing : html`<button class="subtle" type="button" aria-label=${'还原'+label} ?disabled=${disabled || !state.paint}
          @click=${()=>this.edit({paint:undefined})}>↶ 还原</button>`}
      </div>
      ${this.expanded ? html`<div class="column editor">
        <div class="row modes"><gpc-fill-mode .config=${{value:mode,disabled,onChange:m=>this.switchMode(m)}}></gpc-fill-mode>
          ${mode==='gradient'?this.direction(color):nothing}</div>
        ${this.paintFields(this.chartFields(color))}
        ${this.config.immediate ? nothing : html`<div class="compare" role="group" aria-label="填充对照">
          ${this.comparison(baseColor,baseOpacity,true)}${this.comparison(color,opacity,false)}
        </div>`}</div>` : nothing}
      ${this.config.showOverallOpacity === false || (compact && !this.expanded) ? nothing : html`<div class="column level"><div class="heading"><strong>整体不透明度</strong>
        <span>${state.opacity===undefined?html`<span class="muted">默认</span>`:nothing}
          <button class="subtle" type="button" aria-label="还原整体不透明度" ?disabled=${disabled || state.opacity===undefined}
            @click=${()=>this.edit({opacity:undefined})}>↶ 还原</button></span></div>
        <gpc-opacity .config=${{label:(this.config.groupLabel ?? '') + '整体不透明度',hideLabel:true,value:opacity,disabled,
          onChange:n=>this.edit({opacity:n},false,owner),onPreview:n=>this.edit({opacity:n},true,owner)}}></gpc-opacity>
      </div>`}
      ${this.config.immediate || (compact && !this.expanded) ? nothing : html`<div class="row actions"><span class="muted" role="status">${dirty || invalid ? '更改预览中' : ''}</span>
        <button type="button" ?disabled=${disabled || (!dirty && !this.comparing && !invalid)} @click=${()=>this.resetPreview()}>取消</button>
        <button class="apply" type="button" ?disabled=${disabled || !dirty || invalid} @click=${()=>{
          if (this.hasError()) return;
          this.draft=null; this.comparing=false; releasePreview(this); this.config.onChange?.(state); this.requestUpdate();
        }}>应用</button></div>`}
    </div>`);
  }
}
register('gpc-fill', Fill);
