import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { register } from '../shared.js';
import { ColorLibraryPicker } from './library-picker.js';
import { categoricalPresets, sameColors } from './categorical-palettes.js';
import { fitPaletteSheet } from './palette-sheet.js';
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
      dialogTitle:edit.creating ? '新建预设' : '编辑预设',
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
      @click=${()=>manage ? this.openEditor(item) : this.choose(item)}>
      <span class="caption"><strong>${item.label}</strong><small>${item.colors.length} 色 ${manage ? '›' : selected ? '✓' : ''}</small></span>
      ${this.swatch(item)}</button></li>`;
  }
  render() {
    const {value, label='图表默认配色', disabled, scope, onColorsChange, onPreviewColors, onPalettesChange} = this.config;
    const colors = value?.colors ?? [];
    const match = this.matchedPreset();
    const name = match?.label ?? (colors.length ? '自定义' : '');
    const manage = this.managing && onPalettesChange;
    return html`<div class="field" @keydown=${this.keydown}>
      <div class="caption" part="heading"><strong>${label}</strong>
        <button type="button" id="trigger" aria-controls="choices" aria-haspopup="dialog" popovertarget="choices"
          aria-expanded=${Boolean(this.opened)} ?disabled=${disabled}
          @click=${()=>{this.managing=false;this.requestUpdate();}}>换一套</button>
      </div>
      ${colors.length ? html`<div class="colors" role="group" aria-label="当前配色">
        ${onColorsChange ? colors.map((c,i)=>this.slot(c,i,colors)) : this.swatch(value)}</div>` : nothing}
      <div class="caption secondary"><span>${name ? name+' · '+colors.length+' 色' : '请选择配色'}</span>
        ${onColorsChange && colors.length ? html`<button type="button" class="organize" ?disabled=${disabled}
          @click=${this.organize}>整理色块</button>` : nothing}</div></div>
      <section role="dialog" id="choices" ?data-sheet=${Boolean(this.config.panel)} popover="auto" aria-label=${manage ? '管理预设' : '选择配色'}
        @beforetoggle=${this.togglePopup} @keydown=${this.keydown}>
          <header class="caption"><strong>${manage ? '管理预设' : '选择配色'}</strong>
            ${manage ? html`<button class="back" @click=${()=>this.mode(false)}>返回选择配色</button>` :
            html`<button aria-label="关闭选择配色" @click=${()=>{this.dismiss();this.trigger.focus();}}>关闭</button>`}</header>
          <div class="list-body">${manage ? html`<p class="library-note">修改预设后，重新选用才会更新图表。</p>` : nothing}
          <ul aria-label=${manage ? '预设管理列表' : '调色板列表'}>${repeat(this.palettes,p=>p.id,p=>this.presetRow(p,manage,match?.id))}</ul>
          ${this.palettes.length ? nothing : html`<p class="empty">暂无预设</p>`}</div>
          ${onPalettesChange ? html`<div class="bottom">
            ${manage ? html`<button class="add" @click=${()=>this.openEditor()}>新建预设</button>` :
            html`<button class="add" @click=${()=>this.mode(true)}>管理预设</button>`}
            ${manage && this.removed ? html`<button @click=${this.undoDelete}>撤销删除</button>` :
              !manage ? html`<small>${this.palettes.length} 套配色</small>` : nothing}
          </div>` : nothing}</section>
      <span class="sr" role="status">${this.notice}</span>
      ${this.editing ? this.libraryEditor() : onColorsChange && colors.length ? html`<gpc-color-palette-editor
        class="organizer" dialog-only .config=${{label:'当前配色',dialogTitle:'整理色块',panel:this.config.panel,scope,value:colors,disabled,
          onChange:onColorsChange,onPreview:onPreviewColors}} @close=${()=>this.renderRoot.querySelector('.organize')?.focus({preventScroll:true})}
      ></gpc-color-palette-editor>` : nothing}`;
  }
}
register('gpc-color-palette-picker', ColorPalettePicker);
