import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { register } from '../../shared.js';
import { ColorLibraryPicker } from '../shared/library-picker.js';
import { categoricalPresets, sameColors } from './categorical-palettes.js';
import { icon } from '../shared/icons.js';
import { palettePickerStyles } from './palette-picker-styles.js';
import './palette-editor.js';
import '../basic/scale-strip.js';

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
    this.popup.style.height = '';
    super.positionPopup();
    const currentMax = parseFloat(this.popup.style.maxHeight);
    if (Number.isFinite(currentMax)) this.popup.style.maxHeight = Math.min(310, currentMax) + 'px';
  }
  newEntry(seedColors) {
    const entry = super.newEntry();
    return {...entry, label:this.availableName('新预设'), colors:seedColors ? [...seedColors] : (this.config.value?.colors ?? entry.colors)};
  }
  async openEditor(item, seedColors) {
    this.dismiss();
    const source = item ?? this.newEntry(seedColors);
    const editing = {...this.snapshot(source), creating:!item, scope:this.config.scope, allowOpacity:this.allowOpacity};
    this.editing = editing;
    this.requestUpdate();
    await this.updateComplete;
    if (this.editing === editing && this.isConnected) {
      await this.renderRoot.querySelector('[dialog-only]').open();
    }
  }
  reset() { this.removed = null; this.expanded = false; super.reset(); }
  removePreset(source) {
    if (!source || this.config.disabled || !this.config.onPalettesChange || !this.matchesSource(source)) return;
    const index = this.palettes.indexOf(source);
    this.removed = {item:this.snapshot(source), index};
    this.config.onPalettesChange(this.palettes.filter(p => p.id !== source.id));
    this.notice = '已删除「' + source.label + '」';
    this.requestUpdate();
    this.focusItem(null);
  }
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
        close();
        this.removePreset(source);
      })
    }} @close=${onClose}></gpc-color-palette-editor>`;
  }
  undoDelete() {
    if (!this.removed) return;
    const {item,index} = this.removed, list=[...this.palettes];
    if (!this.find(item.id)) {
      list.splice(Math.min(index, list.length), 0, {...item,label:this.availableName(item.label)});
      this.config.onPalettesChange(list);
    }
    this.removed=null; this.requestUpdate(); this.focusItem(item.id);
  }
  async organize() {
    const editor = this.renderRoot.querySelector('.organizer');
    await editor?.open();
  }
  async focusItem(id) {
    await this.updateComplete;
    if (!this.popup?.matches(':popover-open')) return;
    const button = [...this.popup.querySelectorAll('.choice')].find(el => el.dataset.id === id);
    (button ?? this.popup.querySelector('.choice, .add'))?.focus({preventScroll:true});
  }
  slot(color, index, colors) {
    const {scope, disabled, onPreviewColors, onColorsChange, colorContext} = this.config;
    const replace = next => colors.map((old,i) => i === index ? next : old);
    return html`<gpc-color palette-swatch title=${'#'+(index+1)+' · '+color} .config=${{label:'第 '+(index+1)+' 色', value:color,
      scope, disabled, colorContext, format:'css', swatchOnly:true, confirm:true,
      onPreview:next => onPreviewColors?.(next === color ? undefined : replace(next)),
      onChange:next => onColorsChange(replace(next))
    }}></gpc-color>`;
  }
  matchedPreset() {
    const value = this.config.value, preferred = value && this.find(value.id);
    return this.sameChoice(preferred,value) ? preferred : this.palettes.find(p=>sameColors(p.colors,value?.colors));
  }
  segmentedSwatch(colors) {
    const shown = colors.slice(0, 7);
    return html`<span class="seg-strip" aria-hidden="true">${shown.map(c => html`<span class="seg-pill checker"><i style=${styleMap({backgroundColor:c})}></i></span>`)}${colors.length > 7 ? html`<span class="seg-more">+${colors.length - 7}</span>` : nothing}</span>`;
  }
  presetRow(item, activeId) {
    const selected = activeId === item.id, editable = Boolean(this.config.onPalettesChange);
    return html`<li class="preset-row" ?data-active=${selected}><button type="button" class="choice" data-id=${item.id}
      aria-label=${'使用' + item.label} aria-pressed=${selected}
      aria-description=${item.colors.length + ' 色'} @click=${() => this.choose(item)}>
      <span class="preset-name">${item.label}</span>${this.segmentedSwatch(item.colors)}</button>
      <div class="row-tail">
        <span class="mark" aria-hidden="true">${selected ? icon('check') : nothing}</span>
        ${editable ? html`<div class="row-actions">
          <button type="button" class="row-btn" aria-label=${'复制' + item.label} title="复制" @click=${() => this.duplicate(item)}>${icon('copy')}</button>
          <button type="button" class="row-btn" aria-label=${'编辑' + item.label} title="编辑" @click=${() => this.openEditor(item)}>${icon('edit')}</button>
          <button type="button" class="row-btn danger" aria-label=${'删除' + item.label} title="删除" @click=${() => this.removePreset(item)}>${icon('trash')}</button>
        </div>` : nothing}
      </div></li>`;
  }
  render() {
    const {value, label='默认配色', disabled, scope, onColorsChange, onPreviewColors, onPalettesChange, onReset, resetAriaLabel, info} = this.config;
    const colors = value?.colors ?? [];
    const match = this.matchedPreset();
    const name = match?.label ?? (colors.length ? '自定义' : '选择配色');
    const collapse = Boolean(onColorsChange && !this.expanded && colors.length > 8);
    const visibleColors = collapse ? colors.slice(0, 7) : colors;
    return html`<div class="field" @keydown=${this.keydown}>
      <div class="caption" part="heading">
        <span class="caption-main">${onReset ? html`<gpc-reset .config=${{label, ariaLabel: resetAriaLabel, disabled, onReset}}></gpc-reset>` : nothing}<strong>${label}</strong>${info ? html`<gpc-info-hint .config=${info}></gpc-info-hint>` : nothing}</span>
        <button type="button" id="trigger" aria-controls="choices" aria-haspopup="dialog" popovertarget="choices"
          aria-label=${colors.length ? '换一套配色，当前'+name : name} title=${colors.length ? '换一套配色' : name}
          aria-expanded=${Boolean(this.opened)} ?disabled=${disabled}><span>${name}</span>${icon('down')}</button>
        ${!match && colors.length && onPalettesChange ? html`<button type="button" class="icon-action" aria-label="存为预设"
          title="存为新预设" ?disabled=${disabled} @click=${() => this.openEditor(null, colors)}>${icon('bookmark')}</button>` : nothing}
        ${onColorsChange && colors.length ? html`<button type="button" class="icon-action organize" aria-label="整理色块"
          title="整理顺序与增删色块" ?disabled=${disabled} @click=${this.organize}>${icon('organize')}</button>` : nothing}
      </div>
      ${colors.length ? html`<div class="colors" role="group" aria-label="当前配色">
        ${onColorsChange ? html`${visibleColors.map((c,i)=>this.slot(c,i,colors))}${collapse
          ? html`<button type="button" class="overflow-toggle" aria-label=${'展开其余 '+(colors.length - 7)+' 色'}
              title="展开全部色块" ?disabled=${disabled} @click=${()=>{this.expanded=true;this.requestUpdate();}}>+${colors.length - 7}</button>`
          : colors.length > 8
            ? html`<button type="button" class="overflow-toggle" aria-label="收起色块"
                ?disabled=${disabled} @click=${()=>{this.expanded=false;this.requestUpdate();}}>收起</button>`
            : nothing}`
          : this.swatch(value)}</div>` : nothing}
      </div>
      <section role="dialog" id="choices" popover="auto" aria-label="配色预设"
        @beforetoggle=${this.togglePopup} @keydown=${this.keydown}>
          <header class="pop-header">
            <strong>配色预设</strong>
            ${onPalettesChange ? html`<button class="add" type="button" aria-label="新建预设" @click=${()=>this.openEditor()}>${icon('add')}新建</button>` : nothing}
          </header><div class="list-body">
          <ul aria-label="调色板列表">${repeat(this.palettes,p=>p.id,p=>this.presetRow(p,match?.id))}</ul>
          ${this.palettes.length ? nothing : html`<p class="empty">暂无预设</p>`}</div>
          ${this.removed ? html`<div class="bottom"><span>已删除「${this.removed.item.label}」</span>
            <button type="button" class="undo" @click=${this.undoDelete}>撤销删除</button></div>` : nothing}
      </section>
      <span class="sr" role="status">${this.notice}</span>
      ${this.editing ? this.libraryEditor() : onColorsChange && colors.length ? html`<gpc-color-palette-editor
        class="organizer" dialog-only .config=${{label:'当前配色',dialogTitle:'整理配色',panel:this.config.panel,scope,value:colors,disabled,
          onChange:onColorsChange,onPreview:onPreviewColors,
          onSaveAsPreset:onPalettesChange && (draft => {
            this.renderRoot.querySelector('.organizer')?.finish();
            this.openEditor(null, draft);
          })}} @close=${()=>this.renderRoot.querySelector('.organize')?.focus({preventScroll:true})}
      ></gpc-color-palette-editor>` : nothing}`;
  }
}
register('gpc-color-palette-picker', ColorPalettePicker);
