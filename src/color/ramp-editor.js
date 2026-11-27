import { html, nothing, svg } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { PanelControl, register, releasePreview } from '../shared.js';
import { readColor, withAlpha } from './value.js';
import { copyStops, sameStops, interpolatedColor, ordered, pointerOffset } from './stops.js';
import { rampEditorStyles } from './ramp-editor-styles.js';
import './color-input.js';
import { rampStrip } from './scale-strip.js';

const icons = {
  add: svg`<path d="M4 10h12M10 4v12"/>`,
  remove: svg`<path d="M4 10h12"/>`,
  more: svg`<g fill="currentColor" stroke="none"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></g>`,
  previous: svg`<path d="m12 5-5 5 5 5"/>`,
  next: svg`<path d="m8 5 5 5-5 5"/>`
};
const percent = offset => Number((offset * 100).toPrecision(15));
const validOffsets = stops => Array.isArray(stops) && stops.length >= 2 &&
  stops[0]?.offset === 0 && stops.at(-1)?.offset === 1 &&
  stops.every((s, i) => Number.isFinite(s?.offset) && (!i || s.offset > stops[i-1].offset));

/**
 * Edit a stop array. With name, commit both fields through onChange(stops, name).
 * mode:'create' also commits an untouched draft. validateName(name) can check the host's library.
 * onPreview receives only temporary stops and is called without arguments to clear the preview.
 */
class ColorRampEditor extends PanelControl {
  static styles = [PanelControl.styles, rampEditorStyles];
  session = null;
  get label() { return this.config.label || this.config.name || '色带'; }
  get dialog() { return this.renderRoot.querySelector('dialog'); }
  get moreButton() { return this.renderRoot.querySelector('[aria-controls="more"]'); }
  get colorField() { return this.renderRoot.querySelector('gpc-color'); }

  matchesHost() {
    const session = this.session;
    return session && !this.config.disabled && session.scope === this.config.scope &&
      session.originalName === this.config.name && session.creating === (this.config.mode === 'create') &&
      session.allowOpacity === (this.config.allowOpacity !== false) && sameStops(session.original, this.config.value);
  }
  willUpdate(changed) {
    if (changed.has('config') && this.session && !this.matchesHost()) this.finish();
  }
  disconnectedCallback() {
    this.finish();
    super.disconnectedCallback();
  }
  /** Open the editor from a host button when the dialog-only attribute is set. */
  async open() {
    const {value, scope, disabled, allowOpacity, name, mode} = this.config;
    if (disabled || this.session || !this.validValue(value)) return;
    const stops = copyStops(value);
    const session = {original:copyStops(value), stops, scope, allowOpacity:allowOpacity !== false,
      name, originalName:name, creating:mode === 'create',
      selected:stops[Math.floor((stops.length - 1) / 2)]};
    this.session = session;
    this.clearFields();
    this.requestUpdate();
    await this.updateComplete;
    if (this.session !== session || !this.isConnected) return;
    this.dialog.showModal();
    const input = this.renderRoot.querySelector('#ramp-name');
    if (session.creating && input) {
      input.focus({preventScroll:true});
      input.select();
    } else this.focusSelected();
  }
  validValue(value) {
    return validOffsets(value) && value.every(stop => Boolean(readColor(stop.color, 'css', this)));
  }
  updated() {
    const session = this.session;
    if (session?.previewOwner && !this.validValue(this.previewStops(session))) releasePreview(session);
  }
  finish(apply = false) {
    const session = this.session;
    if (!session || (apply && (this.nameError() || this.fieldError() || this.colorField?.valid === false))) return;
    if (apply && !this.validValue(session.stops)) {
      releasePreview(session);
      this.requestUpdate();
      return;
    }
    const name = session.name?.trim();
    const changed = session.creating || name !== session.originalName || !sameStops(session.original, session.stops);
    const onChange = apply && changed && this.matchesHost() ? this.config.onChange : null;
    this.session = null;
    if (this.dialog?.open) this.dialog.close();
    this.requestUpdate();
    releasePreview(session);
    if (onChange) {
      const stops = copyStops(session.stops);
      if (name === undefined) onChange(stops);
      else onChange(stops, name);
    }
    this.dispatchEvent(new Event('close'));
  }
  clearFields() {
    Object.assign(this.session, {text:{}, errors:{}, ink:null, colorValid:true});
  }
  fieldError() {
    const {errors} = this.session;
    return errors.position || errors.alpha || '';
  }
  nameError() {
    const name = this.session.name?.trim();
    if (name === undefined) return '';
    return name ? this.config.validateName?.(name) || '' : '请输入名称。';
  }
  previewStops(session) {
    const value = copyStops(session.stops);
    if (session.ink) value[session.stops.indexOf(session.ink.stop)].color = session.ink.color;
    return value;
  }
  preview() {
    const session = this.session;
    this.requestUpdate();
    if (!this.config.onPreview) return;
    const value = this.previewStops(session);
    if (!this.validValue(value)) {
      releasePreview(session);
      return;
    }
    session.previewOwner = this.config.onPreview;
    session.previewOwner(value);
  }
  focusSelected() {
    this.renderRoot.querySelector('.handle[data-selected]')?.focus({preventScroll:true});
  }
  select(stop, focus = false) {
    const session = this.session;
    if (session.selected !== stop) {
      const hadPreviewInk = Boolean(session.ink);
      this.clearFields();
      session.selected = stop;
      if (hadPreviewInk) this.preview();
      this.requestUpdate();
    }
    if (focus) this.updateComplete.then(() => this.focusSelected());
  }
  endpoint(stop) { return stop.offset === 0 || stop.offset === 1; }
  move(stop, offset) {
    const session = this.session;
    if (this.endpoint(stop) || !Number.isFinite(offset) || offset <= 0 || offset >= 1) return false;
    if (session.stops.some(other => other !== stop && other.offset === offset)) return false;
    stop.offset = offset;
    session.stops = ordered(session.stops);
    return true;
  }
  add(offset) {
    const session = this.session;
    const i = Math.min(session.stops.indexOf(session.selected), session.stops.length - 2);
    offset ??= (session.stops[i].offset + session.stops[i + 1].offset) / 2;
    const existing = session.stops.find(stop => stop.offset === offset);
    if (existing) return this.select(existing, true);
    const right = session.stops.findIndex(stop => stop.offset > offset);
    if (right <= 0) return;
    const start = session.stops[right - 1], end = session.stops[right];
    const fraction = (offset - start.offset) / (end.offset - start.offset);
    const added = {offset, color:interpolatedColor(start, end, fraction, this)};
    session.stops.splice(right, 0, added);
    this.select(added, true);
    this.preview();
  }
  removeStop() {
    const session = this.session;
    if (this.endpoint(session.selected)) return;
    const i = session.stops.indexOf(session.selected);
    session.stops.splice(i, 1);
    this.select(session.stops[i-1], true);
    this.preview();
  }
  menuAction(action) {
    const session = this.session;
    if (action === 'reverse') {
      const offsets = session.stops.map(stop => Number((1 - stop.offset).toPrecision(15)));
      // A representable stop can be closer to zero than the spacing of doubles near one.
      if (!validOffsets(offsets.map(offset => ({offset})).reverse())) return;
      session.stops.forEach((stop, i) => { stop.offset = offsets[i]; });
      session.stops.reverse();
    } else {
      session.name = session.originalName;
      session.stops = copyStops(session.original);
      session.selected = session.stops[Math.floor((session.stops.length - 1) / 2)];
    }
    this.clearFields();
    session.more = false;
    this.preview();
    this.moreButton.focus();
  }
  numberInput(event, field) {
    const session = this.session, stop = session.selected, input = event.currentTarget;
    const n = input.valueAsNumber;
    session.text[field] = input.value;
    let error = '';
    if (field === 'position') {
      if (!Number.isFinite(n) || n <= 0 || n >= 100) error = '中间色标的位置须在 0% 和 100% 之间。';
      else if (!this.move(stop, n / 100)) error = '这个位置已有色标。';
    } else if (!Number.isFinite(n) || n < 0 || n > 100) {
      error = '不透明度须在 0% 到 100% 之间。';
    } else {
      const parsed = readColor(stop.color, 'css', this);
      if (!parsed) { this.requestUpdate(); return; }
      stop.color = withAlpha(parsed, n);
    }
    session.errors[field] = error;
    if (error) this.requestUpdate();
    else this.preview();
  }
  colorInput(stop, hex, previewOnly) {
    const session = this.session;
    if (session?.selected !== stop) return;
    const parsed = readColor(stop.color, 'css', this);
    const color = parsed?.hex === hex ? stop.color : withAlpha({hex, value:hex}, parsed?.alpha ?? 100);
    session.ink = previewOnly && color !== stop.color ? {stop, color} : null;
    if (!previewOnly) stop.color = color;
    this.preview();
  }
  pointerStart(e, stop) {
    const session = this.session;
    if (e.button !== 0 || !e.isPrimary || session.drag) return;
    this.select(stop);
    e.currentTarget.focus({preventScroll:true});
    if (this.endpoint(stop)) return;
    const track = e.currentTarget.parentElement;
    session.drag = {pointer:e.pointerId, stop, offset:stop.offset, track};
    track.setPointerCapture(e.pointerId);
    this.requestUpdate();
  }
  pointerMove(e) {
    const session = this.session, drag = session?.drag;
    if (!drag || e.pointerId !== drag.pointer) return;
    const offset = Math.round(pointerOffset(e, drag.track) * 1000) / 1000;
    if (this.move(drag.stop, offset)) {
      delete session.text.position;
      delete session.errors.position;
      this.preview();
    }
  }
  endDrag(cancel) {
    const session = this.session, drag = session?.drag;
    if (!drag) return;
    session.drag = null;
    if (drag.track.hasPointerCapture(drag.pointer)) drag.track.releasePointerCapture(drag.pointer);
    if (cancel) {
      drag.stop.offset = drag.offset;
      session.stops = ordered(session.stops);
      delete session.text.position;
      this.preview();
    }
    this.requestUpdate();
  }
  handleKey(e, stop) {
    this.select(stop);
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.removeStop(); }
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    const n = percent(stop.offset) + (e.key === 'ArrowRight' ? step : -step);
    if (this.move(stop, n / 100)) {
      delete this.session.text.position;
      delete this.session.errors.position;
      this.preview();
      this.updateComplete.then(() => this.focusSelected());
    }
  }
  cancel(event) {
    event.preventDefault();
    const session = this.session;
    if (!session) return;
    if (session.drag) return this.endDrag(true);
    if (session.more) {
      session.more = false;
      this.moreButton.focus();
      this.requestUpdate();
    } else this.finish();
  }
  dismissMenu(event) {
    const session = this.session;
    if (session?.more && !event.target.closest('#more, [aria-controls="more"]')) {
      session.more = false;
      this.requestUpdate();
    }
  }
  icon(name, label, click, disabled = false) {
    return html`<button type="button" class="icon" title=${label} aria-label=${label}
      ?disabled=${disabled} @click=${click}>${this.symbol(name)}</button>`;
  }
  symbol(name) {
    return svg`<svg viewBox="0 0 20 20" aria-hidden="true">${icons[name]}</svg>`;
  }
  tools(session) {
    const index = session.stops.indexOf(session.selected);
    return html`<div class="tools" role="group" aria-label="色带操作">
      ${this.icon('add', '添加色标', () => this.add())}
      ${this.icon('remove', '移除所选色标', () => this.removeStop(), this.endpoint(session.selected))}
      <span class="divider"></span>
      <button class="icon" title="更多操作" aria-label="更多操作" aria-expanded=${Boolean(session.more)}
        aria-controls="more" @click=${() => { session.more = !session.more; this.requestUpdate(); }}>${this.symbol('more')}</button>
      <div id="more" class="menu" ?hidden=${!session.more}>
        <button @click=${() => this.menuAction('reverse')}>反转色带</button>
        <button ?disabled=${session.name === session.originalName && sameStops(session.original, session.stops) &&
          !this.fieldError() && session.colorValid && !session.ink}
          @click=${() => this.menuAction('restore')}>还原本次修改
          <span class="thumbnail checker" aria-hidden="true">${rampStrip(session.original)}</span></button>
        <div class="paging"><span>色标</span>
          ${this.icon('previous', '上一个色标', () => this.select(session.stops[index - 1]), index === 0)}
          <output aria-label="所选色标序号">${index + 1} / ${session.stops.length}</output>
          ${this.icon('next', '下一个色标', () => this.select(session.stops[index + 1]), index === session.stops.length - 1)}
        </div>
      </div></div>`;
  }
  rail(session) {
    const color = stop => session.ink?.stop === stop ? session.ink.color : stop.color;
    const offsetAt = e => Math.round(pointerOffset(e, e.currentTarget.querySelector('.track')) * 1000) / 1000;
    return html`<div class="ruler" role="group" aria-label="色带与色标" ?data-dragging=${session.drag}
      @dblclick=${e => { if (!e.target.closest('.handle')) this.add(offsetAt(e)); }}>
      <div class="bar checker" style=${styleMap({'--first':color(session.stops[0]), '--last':color(session.stops.at(-1))})}>
        <div class="track">${rampStrip(session.stops, session.ink)}</div></div>
      <div class="track" @pointermove=${this.pointerMove}
        @pointerup=${e => { if (session.drag?.pointer === e.pointerId) this.endDrag(false); }}
        @lostpointercapture=${e => { if (session.drag?.pointer === e.pointerId) this.endDrag(true); }}
        @pointercancel=${e => { if (session.drag?.pointer === e.pointerId) this.endDrag(true); }}>
      ${repeat(session.stops, stop => stop, (stop, i) => html`<button class="handle" role="slider"
        aria-label=${'色标 ' + (i + 1)} aria-valuenow=${percent(stop.offset)} aria-valuemin="0" aria-valuemax="100"
        aria-valuetext=${percent(stop.offset) + '%，' + color(stop)} aria-readonly=${this.endpoint(stop)}
        ?data-selected=${stop === session.selected} style=${styleMap({left:percent(stop.offset)+'%'})}
        @pointerdown=${e => this.pointerStart(e, stop)} @click=${() => this.select(stop)}
        @focus=${() => this.select(stop)} @keydown=${e => this.handleKey(e, stop)}>
        <span class="pin checker"><i style=${styleMap({backgroundColor:color(stop)})}></i></span>
      </button>`)}
      <span class="reading" aria-hidden="true" style=${styleMap({left:'clamp(12px,' + percent(session.selected.offset) + '%,calc(100% - 12px))'})}>
        ${percent(session.selected.offset).toLocaleString('zh-CN', {maximumFractionDigits:2})}%</span></div></div>`;
  }
  numberField(session, field, title, value, disabled = false) {
    return html`<label><span class="field-name">${title}</span><span class="unit">
      <input type="number" inputmode="decimal" min="0" max="100" step="any" required aria-label=${'色标' + title}
        aria-describedby="number-error" aria-invalid=${Boolean(session.errors[field])}
        ?disabled=${disabled} title=${disabled && field === 'position' ? '端点的位置固定' : nothing}
        .value=${session.text[field] ?? String(value)} @input=${e => this.numberInput(e, field)}
        @keydown=${e => { if (e.key === 'Enter' && !session.errors[field]) e.target.blur(); }}>
      <span>%</span></span></label>`;
  }
  render() {
    const session = this.session, value = this.config.value;
    const valid = session || this.validValue(value);
    const stop = session?.selected, parsed = stop && readColor(stop.color, 'css', this);
    const nameError = session && this.nameError();
    return html`<button type="button" class="entry" aria-label=${'编辑' + this.label} aria-haspopup="dialog"
      ?disabled=${this.config.disabled || !valid} @click=${this.open}>
      ${valid ? html`<span class="thumbnail checker">${rampStrip(session?.original ?? value)}</span>` : nothing}
      <span>${this.label}</span><span class="edit">编辑</span></button>
      ${!valid && value != null ? html`<small role="alert" class="error">色带需要有效颜色及从 0 到 1 递增的色标。</small>` : nothing}
      <dialog aria-label=${session?.creating ? '新建色带' : this.label} @cancel=${this.cancel}
        @pointerdown=${this.dismissMenu} @focusin=${this.dismissMenu}>${session ? html`
        <header>${session.name === undefined ? html`<h2>${this.label}</h2>` : html`
          <div class="name-field">
            <input id="ramp-name" type="text" aria-label="色带名称" placeholder="色带名称" autocomplete="off"
              aria-invalid=${Boolean(nameError)} aria-describedby=${nameError ? 'name-error' : nothing}
              .value=${session.name} @input=${e => { session.name = e.target.value; this.requestUpdate(); }}>
            <small id="name-error" class="error" role="alert" ?hidden=${!nameError}>${nameError}</small>
          </div>`}${this.tools(session)}</header>
        <div class="body">${this.rail(session)}
          <div class=${session.allowOpacity ? 'fields' : 'fields no-alpha'}>
            <div class="color-field"><span class="field-name">颜色</span>
              ${keyed(stop, html`<gpc-color compact
                .config=${{label:'色标颜色', format:'hex', value:parsed?.hex ?? stop.color,
                  swatches:session.stops.map(s => s.color), swatchLabel:'色带用色',
                  onValidityChange:valid => {
                    if (this.session !== session || session.selected !== stop || session.colorValid === valid) return;
                    session.colorValid = valid;
                    this.requestUpdate();
                  },
                  onChange:hex => this.colorInput(stop, hex, false),
                  onPreview:hex => this.colorInput(stop, hex, true)}}></gpc-color>`)}
            </div>
            ${this.numberField(session, 'position', '位置', percent(stop.offset), this.endpoint(stop))}
            ${session.allowOpacity ? this.numberField(session, 'alpha', '不透明度', parsed?.alpha ?? '', !parsed) : nothing}
          </div>
          <p id="number-error" class="error" role="alert" ?hidden=${!this.fieldError()}>${this.fieldError()}</p>
          ${this.validValue(session.stops) ? nothing : html`<p class="error" role="alert">色带中有无法解析的颜色。请更换颜色或恢复主题变量后保存。</p>`}
        </div>
        <footer><button class="cancel" @click=${() => this.finish()}>取消</button>
          <button class="apply" ?disabled=${nameError || this.fieldError() || !session.colorValid}
            @click=${() => this.finish(true)}>${session.creating ? '创建' : session.name === undefined ? '应用' : '保存'}</button></footer>` : nothing}
      </dialog>`;
  }
}
register('gpc-color-ramp-editor', ColorRampEditor);
