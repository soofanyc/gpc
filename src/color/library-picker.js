import { html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PanelControl } from '../shared.js';
import { libraryPickerStyles } from './library-picker-styles.js';

const newId = prefix => prefix + '-' + Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('-');
const icons = {
  more:svg`<g fill="currentColor" stroke="none"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></g>`,
  check:svg`<path d="m4 10 4 4 8-9"/>`,
  add:svg`<path d="M4 10h12M10 4v12"/>`,
  down:svg`<path d="m5 8 5 5 5-5"/>`
};
const icon = key => svg`<svg viewBox="0 0 20 20" aria-hidden="true">${icons[key]}</svg>`;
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
    if (this.deleting && !this.matchesSource(this.deleting)) this.deleting = null;
    if (this.menuId && !this.find(this.menuId)) this.menuId = null;
  }
  updated() {
    if (this.popup.matches(':popover-open')) this.position();
  }
  reset() {
    this.editing = null;
    this.opened = false;
    this.notice = '';
    this.clearList();
    this.dismiss();
    this.listeners?.abort();
  }
  disconnectedCallback() {
    this.reset();
    this.requestUpdate();
    super.disconnectedCallback();
  }
  clearList() { this.deleting = null; this.menuId = null; }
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
    } else this.clearList();
    this.requestUpdate();
  }
  position = () => this.positionPopup();
  positionPopup() {
    const popup = this.popup;
    const anchor = this.renderRoot.querySelector('.field').getBoundingClientRect();
    const gap = 5, margin = 6, width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    popup.style.width = Math.min(anchor.width, width - 2 * margin) + 'px';
    popup.style.left = Math.max(margin, Math.min(anchor.left, width - popup.offsetWidth - margin)) + 'px';
    const below = height - margin - anchor.bottom - gap;
    const above = anchor.top - gap - margin;
    const upwards = popup.scrollHeight + 2 > below && above > below;
    popup.style.maxHeight = Math.max(0, upwards ? above : below) + 'px';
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
    const button = [...this.popup.querySelectorAll('.more')].find(el => el.dataset.id === id);
    (button ?? this.popup.querySelector('.add'))?.focus();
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
    this.menuId = null;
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
  confirmDelete(item) {
    this.menuId = null;
    this.deleting = {...this.snapshot(item), scope:this.config.scope};
    this.requestUpdate();
    this.updateComplete.then(() => this.popup.querySelector('.cancel')?.focus());
  }
  cancelDelete() {
    const id = this.deleting.id;
    this.deleting = null;
    this.requestUpdate();
    this.focusItem(id);
  }
  deleteItem(event) {
    event.preventDefault();
    const source = this.deleting;
    if (!source || this.config.disabled || !this.config.onPalettesChange ||
        this.config.scope !== source.scope || !this.matchesSource(source)) return;
    this.deleting = null;
    this.notice = '已删除「' + source.label + '」';
    this.config.onPalettesChange(this.palettes.filter(item => item.id !== source.id));
    this.requestUpdate();
    this.focusItem(null);
  }
  keydown(event) {
    if (event.isComposing) return;
    if (event.key === 'Escape' && this.opened) {
      event.preventDefault();
      event.stopPropagation();
      if (this.deleting) this.cancelDelete();
      else if (this.menuId) {
        const id = this.menuId;
        this.menuId = null;
        this.requestUpdate();
        this.focusItem(id);
      } else {
        this.dismiss();
        this.trigger.focus({preventScroll:true});
      }
      return;
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key) ||
        !event.target.matches('#trigger, .choice') || this.deleting) return;
    event.preventDefault();
    this.showList();
    const choices = [...this.popup.querySelectorAll('.choice')];
    if (!choices.length) return this.focusItem(null);
    const i = choices.indexOf(event.target), up = event.key === 'ArrowUp';
    const next = i < 0 ? (up ? choices.length - 1 : 0) : (i + (up ? -1 : 1) + choices.length) % choices.length;
    choices[next].focus();
  }
  row(item) {
    const active = Boolean(this.sameChoice(item,this.config.value)), expanded = this.menuId === item.id;
    return html`<li><div class="row" ?data-active=${active}>
      <button type="button" class="choice" aria-label=${'使用' + item.label} title=${item.label}
        aria-pressed=${active} @click=${() => this.choose(item)}>
        ${this.swatch(item)}<span class="name">${item.label}</span>${active ? icon('check') : nothing}</button>
      <button type="button" class="more" data-id=${item.id} aria-label=${'管理' + item.label}
        ?disabled=${!this.config.onPalettesChange} title="更多操作" aria-expanded=${expanded} @click=${() => {
          this.menuId = expanded ? null : item.id;
          this.requestUpdate();
        }}>${icon('more')}</button>
    </div>${expanded ? html`<div class="operations" role="group" aria-label=${item.label + '的操作'}>
      <button @click=${() => this.openEditor(item)}>编辑</button>
      <button @click=${() => this.duplicate(item)}>复制</button>
      <button class="danger" @click=${() => this.confirmDelete(item)}>删除</button>
    </div>` : nothing}</li>`;
  }
  render() {
    const {noun} = this.format;
    const {value, label = noun, disabled} = this.config;
    const match = value && this.find(value.id);
    const name = (this.sameChoice(match,value) ? match.label : value?.label) ?? '选择' + noun;
    return html`<div class="field" @keydown=${this.keydown}><span>${label}</span>
      <button type="button" id="trigger" popovertarget="choices" aria-controls="choices"
        aria-label=${label + ' ' + name} aria-expanded=${Boolean(this.opened)} ?disabled=${disabled}>
        ${value ? this.swatch(value) : nothing}<span class="name">${name}</span>${icon('down')}</button></div>
      <section id="choices" popover="auto" aria-label=${'可选' + noun} @beforetoggle=${this.togglePopup} @keydown=${this.keydown}>
        ${this.deleting ? html`<form @submit=${this.deleteItem}>
          <p>删除「${this.deleting.label}」？</p>
          <footer><button type="button" class="cancel" @click=${this.cancelDelete}>取消</button>
            <button type="submit" class="danger">删除</button></footer>
        </form>` : html`
          <ul aria-label=${noun + '列表'}>${repeat(this.palettes, p => p.id, p => this.row(p))}</ul>
          ${this.palettes.length ? nothing : html`<p class="empty">暂无${noun}</p>`}
          <div class="bottom"><button type="button" class="add" ?disabled=${!this.config.onPalettesChange} @click=${() => this.openEditor()}>${icon('add')}新建${noun}</button></div>`}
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
