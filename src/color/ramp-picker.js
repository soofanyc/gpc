import { html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PanelControl, register } from '../shared.js';
import { copyStops, sameStops } from './stops.js';
import { rampStrip } from './scale-strip.js';
import { rampPickerStyles } from './ramp-picker-styles.js';
import './ramp-editor.js';

const snapshot = ({id, label, stops}) => ({id, label, stops:copyStops(stops)});
const newId = () => 'r-' + Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('-');
const neutral = [{offset:0, color:'#f1f3f2'}, {offset:1, color:'#36443e'}];
const icons = {
  more:svg`<g fill="currentColor" stroke="none"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></g>`,
  check:svg`<path d="m4 10 4 4 8-9"/>`,
  add:svg`<path d="M4 10h12M10 4v12"/>`,
  down:svg`<path d="m5 8 5 5 5-5"/>`
};
const icon = key => svg`<svg viewBox="0 0 20 20" aria-hidden="true">${icons[key]}</svg>`;
const swatch = stops => html`<span class="swatch checker" aria-hidden="true">${rampStrip(stops)}</span>`;

/** A flat library of named ramps. onChange returns a detached choice; onPalettesChange returns the updated library. */
class ColorRampPicker extends PanelControl {
  static styles = [PanelControl.styles, rampPickerStyles];
  get palettes() { return this.config.palettes ?? []; }
  get popup() { return this.renderRoot?.getElementById('choices'); }
  get trigger() { return this.renderRoot?.getElementById('trigger'); }
  find(id) { return this.palettes.find(item => item.id === id); }
  applied(item) { return item?.id === this.config.value?.id && sameStops(item?.stops, this.config.value?.stops); }

  willUpdate(changed) {
    if (!changed.has('config')) return;
    const previous = changed.get('config');
    if (this.config.disabled || (previous && previous.scope !== this.config.scope) ||
        (previous?.onPalettesChange && !this.config.onPalettesChange)) {
      this.reset();
      return;
    }
    const edit = this.editing;
    if (edit && (!sameStops(edit.stops, this.find(edit.id)?.stops) ||
        (this.config.allowOpacity !== false) !== edit.allowOpacity)) this.editing = null;
    const source = this.form?.source;
    if (source && !this.formMatches(this.form)) this.form = null;
    if (this.menuId && !this.find(this.menuId)) this.menuId = null;
  }
  updated() {
    if (this.pendingEdit && this.find(this.pendingEdit)) {
      this.openEditor(this.find(this.pendingEdit));
    } else if (this.popup.matches(':popover-open')) this.position();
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
  clearList() { this.form = null; this.menuId = null; this.pendingEdit = null; }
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
  position = () => {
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
  };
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
    this.notice = '已使用「' + item.label + '」';
    this.dismiss();
    this.trigger.focus({preventScroll:true});
    this.config.onChange?.(snapshot(item));
  }
  availableName(base) {
    let name = base;
    for (let n = 2; this.palettes.some(item => item.label === name); n++) name = base + ' ' + n;
    return name;
  }
  duplicate(item) {
    const next = {...snapshot(item), id:newId(), label:this.availableName(item.label + ' 副本')};
    const palettes = [...this.palettes];
    palettes.splice(palettes.indexOf(item) + 1, 0, next);
    this.menuId = null;
    this.notice = '已复制为「' + next.label + '」';
    this.config.onPalettesChange(palettes);
    this.requestUpdate();
    this.focusItem(next.id);
  }
  async openEditor(item) {
    this.pendingEdit = null;
    this.dismiss();
    const editing = {...snapshot(item), scope:this.config.scope, allowOpacity:this.config.allowOpacity !== false};
    this.editing = editing;
    this.requestUpdate();
    await this.updateComplete;
    if (this.editing === editing && this.isConnected) {
      await this.renderRoot.querySelector('gpc-color-ramp-editor').open();
    }
  }
  saveStops(edit, stops) {
    const current = this.find(edit.id);
    if (this.editing !== edit || this.config.disabled || edit.scope !== this.config.scope ||
        !sameStops(edit.stops, current?.stops)) return;
    this.notice = '已保存「' + current.label + '」';
    this.config.onPalettesChange(this.palettes.map(item => item === current ? {...current, stops} : item));
  }
  editorClosed(edit) {
    if (this.editing !== edit) return;
    this.editing = null;
    this.requestUpdate();
    this.showList();
    this.focusItem(edit.id);
  }
  startForm(mode, item) {
    this.menuId = null;
    this.form = {mode, source:item && snapshot(item), scope:this.config.scope,
      name:item?.label ?? this.availableName('新色带'), error:''};
    this.requestUpdate();
    this.updateComplete.then(() => {
      const input = this.popup.querySelector('input');
      (input ?? this.popup.querySelector('.cancel'))?.focus();
      input?.select();
    });
  }
  formMatches({scope, source}) {
    const item = source && this.find(source.id);
    return !this.config.disabled && this.config.scope === scope &&
      (!source || (item?.label === source.label && sameStops(item?.stops, source.stops)));
  }
  cancelForm() {
    const id = this.form.source?.id;
    this.form = null;
    this.requestUpdate();
    this.focusItem(id);
  }
  submitForm(event) {
    event.preventDefault();
    const form = this.form;
    if (!this.formMatches(form)) return;
    const {mode, source} = form;
    const label = form.name.trim();
    if (mode !== 'delete') {
      form.error = !label ? '请输入名称。' :
        this.palettes.some(p => p.id !== source?.id && p.label === label) ? '已有同名色带。' : '';
      if (form.error) {
        this.requestUpdate();
        this.popup.querySelector('input').focus();
        return;
      }
    }
    this.form = null;
    let next;
    if (mode === 'new') {
      const item = {id:newId(), label, stops:copyStops(neutral)};
      next = [...this.palettes, item];
      this.pendingEdit = item.id;
      this.notice = '已创建「' + label + '」';
    } else if (mode === 'rename') {
      this.notice = '已改名为「' + label + '」';
      next = this.palettes.map(item => item.id === source.id ? {...item, label} : item);
    } else {
      next = this.palettes.filter(item => item.id !== source.id);
      this.notice = '已删除「' + source.label + '」';
    }
    this.config.onPalettesChange(next);
    this.requestUpdate();
    if (mode !== 'new') this.focusItem(mode === 'rename' ? source.id : null);
  }
  keydown(event) {
    if (event.isComposing) return;
    if (event.key === 'Escape' && this.opened) {
      event.preventDefault();
      event.stopPropagation();
      if (this.form) this.cancelForm();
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
        !event.target.matches('#trigger, .choice') || this.form) return;
    event.preventDefault();
    this.showList();
    const choices = [...this.popup.querySelectorAll('.choice')];
    if (!choices.length) return this.focusItem(null);
    const i = choices.indexOf(event.target), up = event.key === 'ArrowUp';
    const next = i < 0 ? (up ? choices.length - 1 : 0) : (i + (up ? -1 : 1) + choices.length) % choices.length;
    choices[next].focus();
  }
  row(item) {
    const active = this.applied(item), expanded = this.menuId === item.id;
    return html`<li><div class="row" ?data-active=${active}>
      <button type="button" class="choice" aria-label=${'使用' + item.label} title=${item.label}
        aria-pressed=${active} @click=${() => this.choose(item)}>
        ${swatch(item.stops)}<span class="name">${item.label}</span>${active ? icon('check') : nothing}</button>
      <button type="button" class="more" data-id=${item.id} aria-label=${'管理' + item.label}
        ?disabled=${!this.config.onPalettesChange} title="更多操作" aria-expanded=${expanded} @click=${() => {
          this.menuId = expanded ? null : item.id;
          this.requestUpdate();
        }}>${icon('more')}</button>
    </div>${expanded ? html`<div class="operations" role="group" aria-label=${item.label + '的操作'}>
      <button @click=${() => this.openEditor(item)}>编辑色标</button>
      <button @click=${() => this.startForm('rename', item)}>重命名</button>
      <button @click=${() => this.duplicate(item)}>复制</button>
      <button class="danger" @click=${() => this.startForm('delete', item)}>删除</button>
    </div>` : nothing}</li>`;
  }
  renderForm(form) {
    const deleting = form.mode === 'delete', creating = form.mode === 'new';
    return html`<form @submit=${this.submitForm} novalidate>
      <p>${deleting ? '删除「' + form.source.label + '」？' :
        html`${swatch(form.source?.stops ?? neutral)}${creating ? '新建色带' : '重命名'}`}</p>
      ${deleting ? nothing : html`<label>名称<input aria-label="色带名称" aria-invalid=${Boolean(form.error)}
        aria-describedby="error" autocomplete="off" .value=${form.name} @input=${event => {
          form.name = event.target.value;
          if (form.error) { form.error = ''; this.requestUpdate(); }
        }}></label><small id="error" class="error" role="alert" ?hidden=${!form.error}>${form.error}</small>`}
      <footer><button type="button" class="cancel" @click=${this.cancelForm}>取消</button>
        <button type="submit" class=${deleting ? 'danger' : 'primary'}>${deleting ? '删除' : creating ? '创建' : '保存'}</button>
      </footer></form>`;
  }
  render() {
    const {value, label = '色带', disabled} = this.config;
    const match = value && this.find(value.id);
    const name = (match && this.applied(match) ? match.label : value?.label) ?? '选择色带';
    const edit = this.editing;
    return html`<div class="field" @keydown=${this.keydown}><span>${label}</span>
      <button type="button" id="trigger" popovertarget="choices" aria-controls="choices"
        aria-label=${label + ' ' + name} aria-expanded=${Boolean(this.opened)} ?disabled=${disabled}>
        ${value ? swatch(value.stops) : nothing}<span class="name">${name}</span>${icon('down')}</button></div>
      <section id="choices" popover="auto" aria-label="可选色带" @beforetoggle=${this.togglePopup} @keydown=${this.keydown}>
        ${this.form ? this.renderForm(this.form) : html`
          <ul aria-label="色带列表">${repeat(this.palettes, p => p.id, p => this.row(p))}</ul>
          ${this.palettes.length ? nothing : html`<p class="empty">暂无色带</p>`}
          <div class="bottom"><button type="button" class="add" ?disabled=${!this.config.onPalettesChange} @click=${() => this.startForm('new')}>${icon('add')}新建色带</button></div>`}
      </section><span class="sr" role="status">${this.notice}</span>
      ${edit ? html`<gpc-color-ramp-editor dialog-only .config=${{label:this.find(edit.id)?.label ?? edit.label,
        value:edit.stops, scope:edit.id, allowOpacity:edit.allowOpacity, onChange:stops => this.saveStops(edit, stops)}}
        @close=${() => this.editorClosed(edit)}></gpc-color-ramp-editor>` : nothing}`;
  }
}
register('gpc-color-ramp-picker', ColorRampPicker);
