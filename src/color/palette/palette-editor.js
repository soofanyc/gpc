import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { PanelControl, moveItem, register, releasePreview } from '../../shared.js';
import { colorEditorShell } from '../shared/editor-shell-styles.js';
import { sameColors } from './categorical-palettes.js';
import { paletteEditorStyles } from './palette-editor-styles.js';
import { fitPaletteSheet, fitPaletteSlots } from './palette-sheet.js';
import { icon } from '../shared/icons.js';
import { readColor } from '../shared/value.js';
import '../basic/color-input.js';
import '../basic/scale-strip.js';
import '../../inputs/number.js';

const makeItems = colors => colors.map(color => ({color}));

/**
 * Edit one nonempty ordered color array. Duplicate entries are independent.
 * onPreview(colors) previews a copy; onPreview() releases it. Saving calls
 * onChange(colors) or onChange(colors, name) when the host supplied a name.
 * mode:'create' permits an untouched draft; validateName can check the host library.
 */
class PaletteEditor extends PanelControl {
  static styles = [PanelControl.styles, colorEditorShell, paletteEditorStyles];
  session = null;

  get dialog() { return this.renderRoot.querySelector('dialog'); }
  get slots() { return this.renderRoot.querySelector('.track-grid'); }
  get label() { return this.config.label || this.config.name || '分类调色板'; }

  validPalette(colors) {
    return Array.isArray(colors) && colors.length > 0 &&
      Array.from(colors).every(color => readColor(color, 'css', this));
  }
  owns(session) {
    return Boolean(session) && this.isConnected && this.session === session && !this.config.disabled &&
      this.config.scope === session.scope && this.config.name === session.originalName &&
      session.creating === (this.config.mode === 'create') && sameColors(session.original, this.config.value);
  }
  willUpdate(changed) {
    if (this.session && changed.has('config') && !this.owns(this.session)) this.finish();
  }
  disconnectedCallback() {
    this.finish();
    super.disconnectedCallback();
  }
  /** Open from the built-in entry or an external trigger using dialog-only. */
  async open() {
    const {value, name, scope, disabled} = this.config;
    if (this.session || disabled || !this.isConnected || !this.validPalette(value)) return;
    const items = makeItems(value);
    const session = {original:[...value], originalName:name, name, scope, items, creating:this.config.mode === 'create',
      selected:items[0], orderInvalid:false, colorValid:true};
    this.session = session;
    this.requestUpdate();
    await this.updateComplete;
    if (!this.owns(session)) return;
    this.dialog.showModal();
    this.resizeObserver = new ResizeObserver(() => this.fitSlots());
    this.resizeObserver.observe(this.slots);
    if (this.config.panel) {
      this.resizeObserver.observe(this.config.panel);
      this.positionListeners = new AbortController();
      const options={capture:true, passive:true, signal:this.positionListeners.signal};
      window.addEventListener('scroll',this.positionSheet,options);
      window.addEventListener('resize',this.positionSheet,options);
    }
    this.fitSlots();
    const nameField = this.renderRoot.querySelector('#palette-name');
    if (session.creating && nameField) {
      nameField.focus({preventScroll:true});
      nameField.select();
    } else this.focusSelected();
  }
  positionSheet = () => fitPaletteSheet(this.dialog,this.config.panel);
  fitSlots() {
    this.positionSheet();
    fitPaletteSlots(this.slots, (this.session?.items.length ?? 0) + 1);
  }
  updated() {
    if (this.dialog?.open) this.fitSlots();
    if (this.session?.previewOwner && !this.validPalette(this.colors(true))) releasePreview(this.session);
  }
  colors(preview = false) {
    const {items, selected, ink} = this.session;
    return items.map(item => preview && item === selected && ink ? ink : item.color);
  }
  changed() {
    const s = this.session;
    return s.name?.trim() !== s.originalName || !sameColors(s.original,this.colors());
  }
  validFields() {
    const s = this.session;
    return s.colorValid && this.renderRoot.querySelector('gpc-color')?.valid !== false &&
      !s.orderInvalid;
  }
  validDraft() {
    return this.validFields() && !this.nameError();
  }
  nameError() {
    const name = this.session.name?.trim();
    if (name === undefined) return '';
    return name ? this.config.validateName?.(name) || '' : '请输入调色板名称。';
  }
  preview() {
    this.requestUpdate();
    const s = this.session;
    if (!this.owns(s)) return;
    const colors = this.colors(true);
    if (sameColors(s.original,colors) || !this.validPalette(colors)) {
      releasePreview(s);
    } else if (this.config.onPreview) {
      s.previewOwner = this.config.onPreview;
      s.previewOwner(colors);
    }
  }
  finish(apply = false) {
    const s = this.session;
    if (!s || (apply && !this.validDraft())) return;
    if (apply && !this.validPalette(this.colors())) {
      releasePreview(s);
      this.requestUpdate();
      return;
    }
    const commit = apply && this.owns(s) && (s.creating || this.changed()) ? this.config.onChange : undefined;
    const colors = commit && this.colors();
    this.session = null;
    this.resizeObserver?.disconnect();
    this.positionListeners?.abort();
    if (this.dialog?.open) this.dialog.close();
    this.requestUpdate();
    releasePreview(s);
    if (commit) {
      if (s.name === undefined) commit(colors);
      else commit(colors, s.name.trim());
    }
    this.dispatchEvent(new Event('close'));
  }
  focusSelected() {
    this.renderRoot.querySelector('.slot[aria-pressed=true]')?.focus({preventScroll:true});
  }
  select(item, focus = false) {
    const s = this.session;
    if (item !== s.selected) {
      s.selected = item;
      s.orderInvalid = false;
      s.colorValid = true;
      const hadInk = s.ink != null;
      s.ink = null;
      if (hadInk) this.preview();
      else this.requestUpdate();
    }
    if (focus) this.updateComplete.then(() => this.focusSelected());
  }
  move(index) {
    const s = this.session, previous = s.items.indexOf(s.selected);
    if (index === previous || index < 0 || index >= s.items.length) return;
    s.items = moveItem(s.items,previous,index);
    this.preview();
  }
  add() {
    const s = this.session, copy = {color:s.selected.color};
    s.items.splice(s.items.indexOf(s.selected) + 1, 0, copy);
    this.select(copy,true);
    this.preview();
  }
  removeColor() {
    const s = this.session;
    if (s.items.length === 1) return;
    const index = s.items.indexOf(s.selected);
    s.items.splice(index,1);
    this.select(s.items[Math.min(index,s.items.length - 1)],true);
    this.preview();
  }
  startDrag(event) {
    const slot = event.target.closest('.slot'), s = this.session;
    if (!slot || !event.isPrimary || event.button !== 0 || s.drag) return;
    slot.focus({preventScroll:true});
    if (!this.validFields()) return;
    this.select(s.items[Number(slot.dataset.index)]);
    s.drag = {id:event.pointerId, x:event.clientX, y:event.clientY, original:[...s.items], moving:false};
    this.slots.setPointerCapture(event.pointerId);
  }
  dragOver(event) {
    const drag = this.session.drag;
    if (drag?.id !== event.pointerId) return;
    if (!drag.moving && Math.hypot(event.clientX - drag.x,event.clientY - drag.y) < 5) return;
    drag.moving = true;
    const hit = this.renderRoot.elementFromPoint(event.clientX,event.clientY)?.closest('.slot');
    if (hit) this.move(Number(hit.dataset.index));
  }
  endDrag(revert) {
    const s = this.session, drag = s.drag;
    if (!drag) return;
    s.drag = null;
    if (this.slots.hasPointerCapture(drag.id)) this.slots.releasePointerCapture(drag.id);
    if (!drag.moving) return;
    if (revert) { s.items = drag.original; this.preview(); }
    else this.requestUpdate();
    this.updateComplete.then(() => this.focusSelected());
  }
  slotKeys(event) {
    const s = this.session, index = s.items.indexOf(s.selected), last = s.items.length - 1;
    const next = {ArrowLeft:Math.max(0,index-1), ArrowRight:Math.min(last,index+1), Home:0, End:last}[event.key];
    if (next !== undefined) {
      event.preventDefault();
      if (event.altKey) {
        this.move(next);
        this.updateComplete.then(() => this.focusSelected());
      } else this.select(s.items[next],true);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.removeColor();
    }
  }
  menu(open, focus = false) {
    this.session.more = open;
    if (!open) this.session.orderInvalid = false;
    this.requestUpdate();
    if (focus) this.updateComplete.then(() => this.renderRoot.querySelector('[aria-controls="more"]')?.focus());
  }
  restore() {
    const s = this.session;
    s.items = makeItems(s.original);
    s.name = s.originalName;
    this.select(s.items[0]);
    this.menu(false,true);
    this.preview();
  }
  escape(event) {
    if (event.defaultPrevented || event.isComposing || !this.session) return;
    event.preventDefault();
    event.stopPropagation();
    if (this.session.drag) return this.endDrag(true);
    if (this.session.more) return this.menu(false,true);
    this.finish();
  }
  setColor(item, color, preview) {
    const s = this.session;
    if (s?.selected !== item || !this.owns(s)) return;
    s.ink = preview && item.color !== color ? color : null;
    if (!preview) item.color = color;
    this.preview();
  }
  colorField() {
    const s = this.session, item = s.selected, index = s.items.indexOf(item);
    return keyed(item,html`<div class="color-field"><span class="slot-badge">#${index+1}</span>
      <gpc-color compact .config=${{
        label:'第 '+(index+1)+' 色',format:'css',value:item.color,confirm:true,
        swatchLabel:'调色板',swatches:this.colors(),
        onValidityChange:valid=>{
          if (this.session===s && s.selected===item && s.colorValid!==valid) {
            s.colorValid=valid; this.requestUpdate();
          }
        },
        onChange:color=>this.setColor(item,color,false),
        onPreview:color=>this.setColor(item,color,true)
      }}></gpc-color></div>`);
  }
  slotTools() {
    const s=this.session, item=s.selected, index=s.items.indexOf(item), count=s.items.length;
    const action=(name,glyph,run,disabled=false,cls='icon')=>html`<button type="button" class=${cls} aria-label=${name}
      title=${name} ?disabled=${disabled} @click=${run}>${icon(glyph)}</button>`;
    return html`<div class="slot-tools">
      <div>${action('左移一位','left',()=>this.move(index-1),index===0)}
        ${action('右移一位','right',()=>this.move(index+1),index===count-1)}
        ${action('反转颜色顺序','reverse',()=>{s.items.reverse();this.preview();},count===1)}</div>
      <div>${action('移除所选颜色','trash',this.removeColor,count===1,'icon danger')}
        ${action('还原本次修改','reset',this.restore,!this.changed() && this.validDraft())}
        <button type="button" class="icon" title="更多操作" aria-label="更多操作" aria-controls="more"
          aria-expanded=${Boolean(s.more)} @click=${()=>this.menu(!s.more)}>${icon('more')}</button></div>
    </div>${s.more ? html`<div class="extra" id="more">
      <div class="order"><span>排列序号</span><gpc-number compact .config=${{label:'排列序号',value:index+1,min:1,max:count,step:1,
        validate:n=>Number.isInteger(n) && n>=1 && n<=count ? '' : '请输入 1 至 '+count+' 的整数。',
        onChange:n=>{if (this.session===s && s.selected===item && this.owns(s)) this.move(n-1);}
      }} @input=${event=>{
        const input=event.composedPath()[0];
        s.orderInvalid=input.value==='' || !input.validity.valid;
        this.requestUpdate();
      }} @keyup=${event=>{
        if (event.key==='Escape' && !event.isComposing && s.orderInvalid) {
          s.orderInvalid=false;
          this.requestUpdate();
        }
      }}></gpc-number></div></div>` : nothing}`;
  }
  renderSlots() {
    const s = this.session;
    const stop = (event,revert) => { if (s.drag?.id === event.pointerId) this.endDrag(revert); };
    return html`<div class="track-card"><div class="track-grid"
      ?data-dragging=${s.drag?.moving} @pointerdown=${this.startDrag} @pointermove=${this.dragOver}
      @pointerup=${e=>stop(e,false)} @pointercancel=${e=>stop(e,true)} @lostpointercapture=${e=>stop(e,true)}
      @keydown=${this.slotKeys}>
      <div class="slots" role="group" aria-label="有序色块"
        aria-keyshortcuts="ArrowLeft ArrowRight Home End Alt+ArrowLeft Alt+ArrowRight Alt+Home Alt+End Delete">
        ${repeat(s.items,item=>item,(item,i)=>{
          const active = s.selected === item;
          const color = active && s.ink ? s.ink : item.color;
          return html`<button type="button" class="slot" data-index=${i} aria-pressed=${active}
            tabindex=${active ? 0 : -1} aria-label=${'第 '+(i+1)+' 色，'+color}
            @click=${()=>{if (this.validFields()) this.select(item,true);}}>
            <span class="cell checker"><i style=${styleMap({backgroundColor:color})}></i></span><em>${i+1}</em></button>`;
        })}
      </div>
      <button type="button" class="slot-add" aria-label="添加颜色" title="添加颜色" @click=${this.add}>${icon('add')}</button>
    </div>${this.slotTools()}</div>`;
  }
  render() {
    const s = this.session, {value, disabled} = this.config, valid = s || this.validPalette(value);
    const title = this.config.dialogTitle || (s?.creating ? '新建调色板' : '编辑分类调色板');
    const nameError = s && this.nameError();
    return html`<button type="button" class="entry" aria-haspopup="dialog" aria-label=${'编辑调色板「'+this.label+'」'}
        ?disabled=${disabled || !valid} @click=${this.open}>
      ${valid ? html`<span class="thumbnail checker"><gpc-scale-strip
        .config=${{mode:'bands',colors:s?.original ?? value}}></gpc-scale-strip></span>` : nothing}
      <span class="entry-label">${this.label}</span><span class="edit">编辑</span></button>
      ${!valid && value != null ? html`<small class="error" role="alert">调色板至少需要一个有效颜色。</small>` : nothing}
      <dialog ?data-sheet=${Boolean(this.config.panel)} aria-label=${title} @cancel=${this.escape}
        @keydown=${e=>{if(e.key==='Escape') this.escape(e);}}>
        ${s ? html`<header>
          <button type="button" class="icon" aria-label="取消" title="返回" @click=${()=>this.finish()}>${icon('left')}</button>
          <h2>${title}</h2>
          <button type="button" class="apply" ?disabled=${!this.validDraft()} @click=${()=>this.finish(true)}
          >${this.config.applyLabel || (s.creating ? '创建' : s.name===undefined ? '应用' : '保存')}</button></header>
          <div class="body">${s.name === undefined ? nothing : html`<div class="name">
            <input id="palette-name" type="text" aria-label="调色板名称" placeholder="预设名称"
              autocomplete="off" .value=${s.name} aria-invalid=${Boolean(nameError)}
              aria-describedby=${nameError ? 'name-error' : nothing}
              @input=${e=>{s.name=e.target.value;this.requestUpdate();}}>
            ${nameError ? html`<small id="name-error" class="error" role="alert">${nameError}</small>` : nothing}</div>`}
            <section aria-label="颜色顺序">${this.renderSlots()}</section>
            ${this.colorField()}
            ${this.config.onDuplicate || this.config.onSaveAsPreset ? html`<div class="library-actions">
              ${this.config.onSaveAsPreset ? html`<button type="button" class="plain save-preset" ?disabled=${!this.validFields()}
                @click=${()=>this.config.onSaveAsPreset(this.colors())}>存为预设</button>` : nothing}
              ${this.config.onDuplicate ? html`<button type="button" class="plain" ?disabled=${!this.validFields()}
                @click=${()=>this.config.onDuplicate(this.colors(),s.name?.trim() || this.label)}>复制</button>
                <button type="button" class="plain danger" @click=${this.config.onRemove}>删除预设</button>` : nothing}
            </div>` : nothing}
            ${this.validPalette(this.colors()) ? nothing : html`<p class="error" role="alert">调色板中有无法解析的颜色。请更换颜色或恢复主题变量后保存。</p>`}</div>
          ` : nothing}
      </dialog>`;
  }
}
register('gpc-color-palette-editor', PaletteEditor);
