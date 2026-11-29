import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PanelControl } from '../shared.js';
import { libraryPickerStyles } from './library-picker-styles.js';
import { icon } from './palette-icons.js';

const newId = prefix => prefix + '-' + Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('-');
/** Shared list, independent applied snapshot and editing session for color palettes and ramps. */
export class ColorLibraryPicker extends PanelControl {
  static styles = [PanelControl.styles, libraryPickerStyles];
  get format() { return this.constructor.format; }
  get palettes() { return this.config.palettes ?? this.format.presets ?? []; }
  get popup() { return this.renderRoot?.getElementById('choices'); }
  get trigger() { return this.renderRoot?.getElementById('trigger'); }
  snapshot(item) {
    const {field, copy} = this.format;
    return {id:item.id, label:item.label, [field]:copy(item[field])};
  }
  swatch(item) {
    return html`<span class="swatch checker" aria-hidden="true">${this.format.strip(item[this.format.field])}</span>`;
  }
  sameChoice(left, right) {
    return left && right && left.id === right.id && this.format.same(left[this.format.field],right[this.format.field]);
  }
  find(id) { return this.palettes.find(item => item.id === id); }
  matchesSource(source) {
    const item = this.find(source.id);
    return this.sameChoice(item,source) && item.label === source.label;
  }

  willUpdate(changed) {
    if (!changed.has('config')) return;
    const previous = changed.get('config');
    if (this.config.disabled || (previous && previous.scope !== this.config.scope) ||
        (previous?.onPalettesChange && !this.config.onPalettesChange)) {
      this.reset();
      return;
    }
    const edit = this.editing;
    if (edit && ((!edit.creating && !this.matchesSource(edit)) ||
        this.allowOpacity !== edit.allowOpacity)) this.editing = null;
  }
  updated() {
    if (this.popup.matches(':popover-open')) this.position();
  }
  reset() {
    this.editing = null;
    this.opened = false;
    this.notice = '';
    this.removed = null;
    this.dismiss();
    this.listeners?.abort();
  }
  disconnectedCallback() {
    this.reset();
    this.requestUpdate();
    super.disconnectedCallback();
  }
  dismiss() {
    if (this.popup?.matches(':popover-open')) this.popup.hidePopover();
  }
  togglePopup(event) {
    this.opened = event.newState === 'open';
    this.listeners?.abort();
    if (this.opened) {
      this.listeners = new AbortController();
      const {signal} = this.listeners;
      const options = {capture:true, passive:true, signal};
      const observer = new ResizeObserver(this.position);
      observer.observe(this.renderRoot.querySelector('.field'));
      signal.addEventListener('abort', () => observer.disconnect(), {once:true});
      window.addEventListener('resize', this.position, options);
      window.addEventListener('scroll', this.position, options);
      // Scroll events inside an embedding panel's shadow root stay in that root.
      const root = this.getRootNode();
      if (root instanceof ShadowRoot) root.addEventListener('scroll', this.position, options);
    } else this.removed = null;
    this.requestUpdate();
  }
  position = () => this.positionPopup();
  positionPopup() {
    const popup = this.popup;
    const anchor = this.renderRoot.querySelector('.field').getBoundingClientRect();
    const gap = 5, margin = 6, width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    popup.style.width = Math.min(Math.max(anchor.width, 280), width - 2 * margin) + 'px';
    popup.style.left = Math.max(margin, Math.min(anchor.left, width - popup.offsetWidth - margin)) + 'px';
    const below = height - margin - anchor.bottom - gap;
    const above = anchor.top - gap - margin;
    const maxAllowed = Math.min(310, Math.max(below, above));
    const upwards = Math.min(popup.scrollHeight + 2, maxAllowed) > below && above > below;
    popup.style.maxHeight = Math.max(0, Math.min(310, upwards ? above : below)) + 'px';
    popup.style.top = (upwards ? anchor.top - gap - popup.offsetHeight : anchor.bottom + gap) + 'px';
  }
  showList() {
    if (this.isConnected && !this.config.disabled && !this.popup.matches(':popover-open')) {
      this.popup.showPopover({source:this.trigger});
    }
  }
  async focusItem(id) {
    await this.updateComplete;
    if (!this.popup?.matches(':popover-open')) return;
    const button = [...this.popup.querySelectorAll('.choice')].find(el => el.dataset.id === id);
    (button ?? this.popup.querySelector('.choice, .add'))?.focus({preventScroll:true});
  }
  choose(item) {
    if (this.config.disabled || !this.matchesSource(item)) return;
    this.notice = '已使用「' + item.label + '」';
    this.dismiss();
    this.trigger.focus({preventScroll:true});
    this.config.onChange?.(this.snapshot(item));
  }
  availableName(base) {
    let name = base;
    for (let n = 2; this.palettes.some(item => item.label === name); n++) name = base + ' ' + n;
    return name;
  }
  duplicate(item, copy = item) {
    const next = {...this.snapshot(copy), id:newId(this.format.prefix), label:this.availableName(copy.label + ' 副本')};
    const palettes = [...this.palettes];
    palettes.splice(palettes.indexOf(item) + 1, 0, next);
    this.notice = '已复制为「' + next.label + '」';
    this.config.onPalettesChange?.(palettes);
    this.requestUpdate();
    this.focusItem(next.id);
  }
  newEntry() {
    const {field,prefix,noun,initialValue}=this.format;
    return {id:newId(prefix),label:this.availableName('新' + noun),[field]:initialValue};
  }
  async openEditor(item) {
    this.dismiss();
    const source = item ?? this.newEntry();
    const editing = {...this.snapshot(source), creating:!item, scope:this.config.scope, allowOpacity:this.allowOpacity};
    this.editing = editing;
    this.requestUpdate();
    await this.updateComplete;
    if (this.editing === editing && this.isConnected) {
      await this.renderRoot.querySelector('[dialog-only]').open();
    }
  }
  saveEntry(edit, value, label) {
    if (this.editing !== edit || this.config.disabled || !this.config.onPalettesChange || edit.scope !== this.config.scope ||
        (!edit.creating && !this.matchesSource(edit))) return;
    const entry = {id:edit.id, label, [this.format.field]:value};
    this.notice = (edit.creating ? '已创建「' : '已保存「') + label + '」';
    this.config.onPalettesChange(edit.creating ? [...this.palettes, entry] :
      this.palettes.map(item => item.id === edit.id ? {...item, ...entry} : item));
  }
  editorClosed(edit) {
    if (this.editing !== edit) return;
    this.editing = null;
    this.requestUpdate();
    this.showList();
    this.focusItem(edit.id);
  }
  removeEntry(source) {
    if (!source || this.config.disabled || !this.config.onPalettesChange || !this.matchesSource(source)) return;
    const index = this.palettes.indexOf(source);
    this.removed = {item:this.snapshot(source), index};
    this.notice = '已删除「' + source.label + '」';
    this.config.onPalettesChange(this.palettes.filter(item => item.id !== source.id));
    this.requestUpdate();
    this.focusItem(null);
  }
  undoDelete() {
    if (!this.removed || this.config.disabled || !this.config.onPalettesChange) return;
    const {item, index} = this.removed, list = [...this.palettes];
    if (!this.find(item.id)) {
      list.splice(Math.min(index, list.length), 0, {...item, label:this.availableName(item.label)});
      this.config.onPalettesChange(list);
    }
    this.removed = null;
    this.requestUpdate();
    this.focusItem(item.id);
  }
  keydown(event) {
    if (event.isComposing) return;
    if (event.key === 'Escape' && this.opened) {
      event.preventDefault();
      event.stopPropagation();
      this.dismiss();
      this.trigger.focus({preventScroll:true});
      return;
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key) || !event.target.matches('#trigger, .choice')) return;
    event.preventDefault();
    this.showList();
    const choices = [...this.popup.querySelectorAll('.choice')];
    if (!choices.length) return this.focusItem(null);
    const i = choices.indexOf(event.target), up = event.key === 'ArrowUp';
    const next = i < 0 ? (up ? choices.length - 1 : 0) : (i + (up ? -1 : 1) + choices.length) % choices.length;
    choices[next].focus();
  }
  row(item) {
    const active = Boolean(this.sameChoice(item,this.config.value)), editable = Boolean(this.config.onPalettesChange);
    return html`<li class="preset-row" ?data-active=${active}><button type="button" class="choice" data-id=${item.id}
      aria-label=${'使用' + item.label} title=${item.label} aria-pressed=${active} @click=${() => this.choose(item)}>
      <span class="name">${item.label}</span>${this.swatch(item)}</button>
      <div class="row-tail">
        <span class="mark" aria-hidden="true">${active ? icon('check') : nothing}</span>
        ${editable ? html`<div class="row-actions">
          <button type="button" class="row-btn" aria-label=${'复制' + item.label} title="复制" @click=${() => this.duplicate(item)}>${icon('copy')}</button>
          <button type="button" class="row-btn" aria-label=${'编辑' + item.label} title="编辑" @click=${() => this.openEditor(item)}>${icon('edit')}</button>
          <button type="button" class="row-btn danger" aria-label=${'删除' + item.label} title="删除" @click=${() => this.removeEntry(item)}>${icon('trash')}</button>
        </div>` : nothing}
      </div></li>`;
  }
  render() {
    const {noun} = this.format;
    const {value, label = noun, disabled, onPalettesChange} = this.config;
    const match = value && this.find(value.id);
    const name = (this.sameChoice(match,value) ? match.label : value?.label) ?? '选择' + noun;
    return html`<div class="field" @keydown=${this.keydown}><strong>${label}</strong>
      <button type="button" id="trigger" popovertarget="choices" aria-controls="choices"
        aria-label=${label + ' ' + name} aria-expanded=${Boolean(this.opened)} ?disabled=${disabled}>
        ${value ? this.swatch(value) : nothing}<span class="name">${name}</span>${icon('down')}</button></div>
      <section id="choices" popover="auto" aria-label=${'可选' + noun} @beforetoggle=${this.togglePopup} @keydown=${this.keydown}>
        <header class="pop-header">
          <strong>${noun}预设</strong>
          ${onPalettesChange ? html`<button type="button" class="add" aria-label=${'新建' + noun} @click=${() => this.openEditor()}>${icon('add')}新建</button>` : nothing}
        </header>
        <div class="list-body">
          <ul aria-label=${noun + '列表'}>${repeat(this.palettes, p => p.id, p => this.row(p))}</ul>
          ${this.palettes.length ? nothing : html`<p class="empty">暂无${noun}</p>`}
        </div>
        ${this.removed ? html`<div class="bottom"><span>已删除「${this.removed.item.label}」</span>
          <button type="button" class="undo" @click=${this.undoDelete}>撤销删除</button></div>` : nothing}
      </section><span class="sr" role="status">${this.notice}</span>
      ${this.libraryEditor()}`;
  }
  libraryEditor() {
    const edit = this.editing;
    const {noun,field} = this.format;
    return edit ? this.renderEditor({
        name:edit.label, mode:edit.creating ? 'create' : 'edit', value:edit[field], scope:edit.id,
        validateName:name => this.palettes.some(item => item.id !== edit.id && item.label === name) ? '已有同名' + noun + '。' : '',
        onChange:(value,name) => this.saveEntry(edit,value,name)
      }, () => this.editorClosed(edit)) : nothing;
  }
}
