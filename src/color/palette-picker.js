import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { register } from '../shared.js';
import { ColorLibraryPicker } from './library-picker.js';
import { categoricalPresets, sameColors } from './categorical-palettes.js';
import { fitPaletteSheet, fitPaletteSlots } from './palette-sheet.js';
import { icon } from './palette-icons.js';
import { palettePickerStyles } from './palette-picker-styles.js';
import './palette-editor.js';
import './scale-strip.js';

/**
 * Edit an ordered palette or choose a detached preset with onChange(preset).
 * onColorsChange(colors) enables individual swatches and reordering. onPreviewColors()
 * releases a temporary preview. onPalettesChange(list) edits only the preset library.
 */
class ColorPalettePicker extends ColorLibraryPicker {
  static styles = [...ColorLibraryPicker.styles, palettePickerStyles];
  static format = {
    noun:'调色板', field:'colors', prefix:'p', presets:categoricalPresets,
    initialValue:categoricalPresets[0].colors, copy:colors => [...colors], same:sameColors,
    strip:colors => html`<gpc-scale-strip .config=${{mode:'bands', colors}}></gpc-scale-strip>`
  };
  positionPopup() {
    if (!fitPaletteSheet(this.popup,this.config.panel)) {
      this.popup.style.height='';
      super.positionPopup();
    }
  }
  updated() {
    super.updated();
    if (!this.isConnected) return;
    this.resizeObserver ??= new ResizeObserver(() => this.fitSlots());
    this.resizeObserver.observe(this.renderRoot.querySelector('.field'));
    this.fitSlots();
  }
  fitSlots() {
    if (this.config.onColorsChange) fitPaletteSlots(this.renderRoot.querySelector('.colors'),this.config.value?.colors?.length);
  }
  disconnectedCallback() {
    this.resizeObserver?.disconnect();
    super.disconnectedCallback();
  }
  newEntry() {
    const entry = super.newEntry();
    return {...entry, label:this.availableName('新预设'), colors:this.config.value?.colors ?? entry.colors};
  }
  reset() { this.removed = null; super.reset(); }
  renderEditor(config, onClose) {
    const edit = this.editing, source = this.find(edit.id);
    const current = () => this.editing === edit && this.matchesSource(edit);
    const close = () => this.renderRoot.querySelector('[dialog-only]').finish();
    return html`<gpc-color-palette-editor dialog-only .config=${{...config,panel:this.config.panel,
      dialogTitle:edit.creating ? '新建预设' : '编辑预设',applyLabel:'保存预设',
      onDuplicate:source && ((colors,label)=>{
        if (!current()) return;
        close(); this.duplicate(source,{...source,colors,label});
      }),
      onRemove:source && (()=>{
        if (!current()) return;
        const index=this.palettes.indexOf(source);
        close();
        this.removed={item:this.snapshot(source),index};
        this.config.onPalettesChange(this.palettes.filter(p=>p.id!==source.id));
        this.notice='已删除「'+source.label+'」'; this.requestUpdate();
        this.focusItem(null);
      })
    }} @close=${onClose}></gpc-color-palette-editor>`;
  }
  undoDelete() {
    const {item,index} = this.removed, list=[...this.palettes];
    if (!this.find(item.id)) {
      list.splice(index,0,{...item,label:this.availableName(item.label)});
      this.config.onPalettesChange(list);
    }
    this.removed=null; this.requestUpdate(); this.focusItem(item.id);
  }
  async mode(managing) {
    this.managing = managing;
    this.clearList();
    this.requestUpdate();
    await this.updateComplete;
    const focus = this.popup.querySelector(managing ? '.back' : '.choice[aria-pressed=true]') ?? this.popup.querySelector('.choice, .add');
    focus?.focus({preventScroll:true});
  }
  async organize() {
    const editor = this.renderRoot.querySelector('.organizer');
    await editor?.open();
  }
  keydown(event) {
    if (!event.isComposing && event.key === 'Escape' && this.opened && this.managing) {
      event.preventDefault();
      event.stopPropagation();
      this.mode(false);
      return;
    }
    if (!this.opened && event.target === this.trigger) this.managing=false;
    super.keydown(event);
  }
  slot(color, index, colors) {
    const {scope, disabled, onPreviewColors, onColorsChange, colorContext} = this.config;
    const replace = next => colors.map((old,i) => i === index ? next : old);
    return html`<gpc-color palette-swatch title=${'第 '+(index+1)+' 色 · '+color} .config=${{label:'第 '+(index+1)+' 色', value:color,
      scope, disabled, colorContext, format:'css', swatchOnly:true, confirm:true,
      onPreview:next => onPreviewColors?.(next === color ? undefined : replace(next)),
      onChange:next => onColorsChange(replace(next))
    }}></gpc-color>`;
  }
  matchedPreset() {
    const value = this.config.value, preferred = value && this.find(value.id);
    return this.sameChoice(preferred,value) ? preferred : this.palettes.find(p=>sameColors(p.colors,value?.colors));
  }
  presetRow(item, manage, activeId) {
    const selected = activeId === item.id;
    return html`<li><button type="button" class=${manage ? 'choice more' : 'choice'} data-id=${item.id}
      aria-label=${(manage ? '编辑' : '使用')+item.label} aria-pressed=${manage ? nothing : selected}
      aria-description=${item.colors.length+' 色'} @click=${()=>manage ? this.openEditor(item) : this.choose(item)}>
      <span class="preset-name">${item.label}</span>${this.swatch(item)}
      <span class="mark">${manage ? icon('edit') : selected ? icon('check') : nothing}</span></button></li>`;
  }
  render() {
    const {value, label='默认配色', disabled, scope, onColorsChange, onPreviewColors, onPalettesChange} = this.config;
    const colors = value?.colors ?? [];
    const match = this.matchedPreset();
    const name = match?.label ?? (colors.length ? '自定义' : '选择配色');
    const manage = this.managing && onPalettesChange;
    return html`<div class="field" @keydown=${this.keydown}>
      <div class="caption" part="heading"><strong>${label}</strong>
        <button type="button" id="trigger" aria-controls="choices" aria-haspopup="dialog" popovertarget="choices"
          aria-label=${colors.length ? '换一套配色，当前'+name : name} title=${colors.length ? '换一套配色' : name}
          aria-expanded=${Boolean(this.opened)} ?disabled=${disabled}
          @click=${()=>{this.managing=false;this.requestUpdate();}}><span>${name}</span>${icon('down')}</button>
        ${onColorsChange && colors.length ? html`<button type="button" class="organize" aria-label="整理色块"
          title="增删、移动色块" ?disabled=${disabled} @click=${this.organize}>整理</button>` : nothing}
      </div>
      ${colors.length ? html`<div class="colors" role="group" aria-label="当前配色">
        ${onColorsChange ? colors.map((c,i)=>this.slot(c,i,colors)) : this.swatch(value)}</div>` : nothing}
      </div>
      <section role="dialog" id="choices" ?data-sheet=${Boolean(this.config.panel)} popover="auto" aria-label=${manage ? '管理预设' : '配色预设'}
        @beforetoggle=${this.togglePopup} @keydown=${this.keydown}>
          <header class="caption">
            <button type="button" class="back" aria-label=${manage ? '返回选择配色' : '返回配色设置'} title="返回"
              @click=${()=>{if (manage) this.mode(false); else {this.dismiss();this.trigger.focus();}}}>${icon('left')}</button>
            <strong>${manage ? '管理预设' : '配色预设'}</strong>
            ${onPalettesChange ? manage
              ? html`<button class="add" type="button" aria-label="新建预设" @click=${()=>this.openEditor()}>${icon('add')}新建</button>`
              : html`<button class="add" type="button" aria-label="管理预设" @click=${()=>this.mode(true)}>管理</button>` : nothing}
          </header><div class="list-body">
          <ul aria-label=${manage ? '预设管理列表' : '调色板列表'}>${repeat(this.palettes,p=>p.id,p=>this.presetRow(p,manage,match?.id))}</ul>
          ${this.palettes.length ? nothing : html`<p class="empty">暂无预设</p>`}</div>
          ${manage && this.removed ? html`<div class="bottom"><button type="button" @click=${this.undoDelete}>撤销删除</button></div>` : nothing}
      </section>
      <span class="sr" role="status">${this.notice}</span>
      ${this.editing ? this.libraryEditor() : onColorsChange && colors.length ? html`<gpc-color-palette-editor
        class="organizer" dialog-only .config=${{label:'当前配色',dialogTitle:'整理色块',panel:this.config.panel,scope,value:colors,disabled,
          onChange:onColorsChange,onPreview:onPreviewColors}} @close=${()=>this.renderRoot.querySelector('.organize')?.focus({preventScroll:true})}
      ></gpc-color-palette-editor>` : nothing}`;
  }
}
register('gpc-color-palette-picker', ColorPalettePicker);
