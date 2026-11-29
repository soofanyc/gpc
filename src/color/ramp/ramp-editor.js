import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { PanelControl, register, releasePreview } from '../../shared.js';
import { readColor, withAlpha } from '../shared/value.js';
import { copyStops, sameStops, interpolatedColor, ordered, pointerOffset } from '../shared/stops.js';
import { icon } from '../shared/icons.js';
import { rampEditorStyles } from './ramp-editor-styles.js';
import '../basic/color-input.js';
import { rampStrip } from '../basic/scale-strip.js';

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
  reverse() {
    const session = this.session;
    const offsets = session.stops.map(stop => Number((1 - stop.offset).toPrecision(15)));
    // A representable stop can be closer to zero than the spacing of doubles near one.
    if (!validOffsets(offsets.map(offset => ({offset})).reverse())) return;
    session.stops.forEach((stop, i) => { stop.offset = offsets[i]; });
    session.stops.reverse();
    this.clearFields();
    this.preview();
  }
  restore() {
    const session = this.session;
    session.name = session.originalName;
    session.stops = copyStops(session.original);
    session.selected = session.stops[Math.floor((session.stops.length - 1) / 2)];
    this.clearFields();
    this.preview();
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
  sliderAlpha(event) {
    const session = this.session, stop = session.selected;
    const n = Math.round(event.currentTarget.valueAsNumber * 10) / 10;
    const parsed = readColor(stop.color, 'css', this);
    if (!parsed) return;
    session.text.alpha = String(n);
    session.errors.alpha = '';
    stop.color = withAlpha(parsed, n);
    this.preview();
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
    this.finish();
  }
  toolBtn(glyph, label, run, disabled = false, cls = 'icon') {
    return html`<button type="button" class=${cls} title=${label} aria-label=${label}
      ?disabled=${disabled} @click=${run}>${icon(glyph)}</button>`;
  }
  rulerCard(session) {
    const index = session.stops.indexOf(session.selected);
    const untouched = session.name === session.originalName && sameStops(session.original, session.stops) &&
      !this.fieldError() && session.colorValid && !session.ink;
    const color = stop => session.ink?.stop === stop ? session.ink.color : stop.color;
    const offsetAt = e => Math.round(pointerOffset(e, e.currentTarget.querySelector('.track')) * 1000) / 1000;
    return html`<div class="ruler-card">
      <div class="ruler-wrap"><div class="ruler" role="group" aria-label="色带与色标" ?data-dragging=${session.drag}
        @dblclick=${e => { if (!e.target.closest('.handle')) this.add(offsetAt(e)); }}>
        <div class="bar checker" style=${styleMap({'--first':color(session.stops[0]), '--last':color(session.stops.at(-1))})}>
          <div class="track">${rampStrip(session.stops, session.ink)}</div></div>
        <div class="track" @pointermove=${this.pointerMove}
          @pointerup=${e => { if (session.drag?.pointer === e.pointerId) this.endDrag(false); }}
          @lostpointercapture=${e => { if (session.drag?.pointer === e.pointerId) this.endDrag(true); }}
          @pointercancel=${e => { if (session.drag?.pointer === e.pointerId) this.endDrag(true); }}>
        ${repeat(session.stops, stop => stop, (stop, i) => {
          const end = this.endpoint(stop);
          return html`<button type="button" class="handle" role="slider"
            aria-label=${'色标 ' + (i + 1)} aria-valuenow=${percent(stop.offset)} aria-valuemin="0" aria-valuemax="100"
            aria-valuetext=${percent(stop.offset) + '%，' + color(stop)} aria-readonly=${end}
            title=${end ? (stop.offset === 0 ? '起点（固定 0%）' : '终点（固定 100%）') : `色标 ${i + 1} (${percent(stop.offset)}%)`}
            ?data-selected=${stop === session.selected} style=${styleMap({left:percent(stop.offset)+'%'})}
            @pointerdown=${e => this.pointerStart(e, stop)} @click=${() => this.select(stop)}
            @focus=${() => this.select(stop)} @keydown=${e => this.handleKey(e, stop)}>
            <span class="pin checker"><i style=${styleMap({backgroundColor:color(stop)})}></i></span>
          </button>`;
        })}
        <span class="reading" aria-hidden="true" style=${styleMap({left:'clamp(14px,' + percent(session.selected.offset) + '%,calc(100% - 14px))'})}>
          ${percent(session.selected.offset).toLocaleString('zh-CN', {maximumFractionDigits:2})}%</span></div></div></div>
      <div class="ruler-tools" role="group" aria-label="色带操作">
        <div>
          ${this.toolBtn('left', '上一个色标', () => this.select(session.stops[index - 1]), index === 0)}
          <output class="step-counter" aria-label="所选色标序号">${index + 1} / ${session.stops.length}</output>
          ${this.toolBtn('right', '下一个色标', () => this.select(session.stops[index + 1]), index === session.stops.length - 1)}
          <span class="divider" aria-hidden="true"></span>
          ${this.toolBtn('reverse', '反转色带', () => this.reverse())}
        </div>
        <div>
          ${this.toolBtn('add', '添加色标', () => this.add())}
          ${this.toolBtn('trash', '移除所选色标', () => this.removeStop(), this.endpoint(session.selected), 'icon danger')}
          ${this.toolBtn('reset', '还原本次修改', () => this.restore(), untouched)}
        </div>
      </div>
    </div>`;
  }
  render() {
    const session = this.session, value = this.config.value;
    const valid = session || this.validValue(value);
    const stop = session?.selected, parsed = stop && readColor(stop.color, 'css', this);
    const nameError = session && this.nameError();
    const isEnd = stop && this.endpoint(stop);
    const visibleColor = session && stop ? (session.ink?.stop === stop ? session.ink.color : stop.color) : '';
    const alphaValue = session?.text.alpha ?? (parsed ? String(parsed.alpha) : '');
    const alphaNum = parsed ? parsed.alpha : 100;
    const dialogTitle = session?.creating ? '新建色带' : session?.name !== undefined ? '编辑色带' : this.label;
    return html`<button type="button" class="entry" aria-label=${'编辑' + this.label} aria-haspopup="dialog"
      ?disabled=${this.config.disabled || !valid} @click=${this.open}>
      ${valid ? html`<span class="thumbnail checker">${rampStrip(session?.original ?? value)}</span>` : nothing}
      <span>${this.label}</span><span class="edit">编辑</span></button>
      ${!valid && value != null ? html`<small role="alert" class="error">色带需要有效颜色及从 0 到 1 递增的色标。</small>` : nothing}
      <dialog aria-label=${session?.creating ? '新建色带' : this.label} @cancel=${this.cancel}>${session ? html`
        <header>
          <h2>${dialogTitle}</h2>
          <button type="button" class="icon" aria-label="关闭" title="关闭" @click=${() => this.finish()}>${icon('close')}</button>
        </header>
        <div class="body">
          ${session.name === undefined ? nothing : html`<div class="name-field">
            <input id="ramp-name" type="text" aria-label="色带名称" placeholder="色带名称" autocomplete="off"
              aria-invalid=${Boolean(nameError)} aria-describedby=${nameError ? 'name-error' : nothing}
              .value=${session.name} @input=${e => { session.name = e.target.value; this.requestUpdate(); }}>
            <small id="name-error" class="error" role="alert" ?hidden=${!nameError}>${nameError}</small>
          </div>`}
          ${this.rulerCard(session)}
          <div class="stop-panel">
            <div class="stop-top">
              ${keyed(stop, html`<gpc-color compact
                .config=${{label:'色标颜色', format:'hex', value:parsed?.hex ?? stop.color, previewFill:visibleColor,
                  swatches:session.stops.map(s => s.color), swatchLabel:'色带用色',
                  onValidityChange:valid => {
                    if (this.session !== session || session.selected !== stop || session.colorValid === valid) return;
                    session.colorValid = valid;
                    this.requestUpdate();
                  },
                  onChange:hex => this.colorInput(stop, hex, false),
                  onPreview:hex => this.colorInput(stop, hex, true)}}></gpc-color>`)}
              ${isEnd
                ? html`<span class="endpoint-tag" title="首尾端点位置固定">${stop.offset === 0 ? '起点 0%' : '终点 100%'}</span>`
                : html`<label class="pos-wrap">位置<span class="unit-pill">
                    <input type="number" inputmode="decimal" min="0" max="100" step="any" required aria-label="色标位置"
                      aria-describedby="number-error" aria-invalid=${Boolean(session.errors.position)}
                      .value=${session.text.position ?? String(percent(stop.offset))}
                      @input=${e => this.numberInput(e, 'position')}
                      @keydown=${e => { if (e.key === 'Enter' && !session.errors.position) e.target.blur(); }}>
                    <span>%</span></span></label>`}
            </div>
            ${session.allowOpacity ? html`<div class="alpha-row">
              <div class="alpha-track" style=${`--ink-color:${parsed?.hex ?? 'var(--pc-accent)'};--thumb:${parsed?.hex ?? 'var(--pc-accent)'}`}>
                <input type="range" min="0" max="100" step="any" aria-label="色标不透明度滑块"
                  ?disabled=${!parsed} .value=${String(alphaNum)} @input=${e => this.sliderAlpha(e)}>
              </div>
              <span class="unit-pill" title="透明度 (0–100%)">
                <input type="number" inputmode="decimal" min="0" max="100" step="any" required aria-label="色标不透明度"
                  aria-describedby="number-error" aria-invalid=${Boolean(session.errors.alpha)}
                  ?disabled=${!parsed} .value=${alphaValue}
                  @input=${e => this.numberInput(e, 'alpha')}
                  @keydown=${e => { if (e.key === 'Enter' && !session.errors.alpha) e.target.blur(); }}>
                <span>%</span>
              </span>
            </div>` : nothing}
          </div>
          <p id="number-error" class="error" role="alert" ?hidden=${!this.fieldError()}>${this.fieldError()}</p>
          ${this.validValue(session.stops) ? nothing : html`<p class="error" role="alert">色带中有无法解析的颜色。请更换颜色或恢复主题变量后保存。</p>`}
        </div>
        <footer>
          <span class="foot-hint">双击色带可新增色标</span>
          <div class="foot-btns">
            <button type="button" class="cancel" @click=${() => this.finish()}>取消</button>
            <button type="button" class="apply" ?disabled=${nameError || this.fieldError() || !session.colorValid}
              @click=${() => this.finish(true)}>${session.creating ? '创建' : session.name === undefined ? '应用' : '保存'}</button>
          </div>
        </footer>` : nothing}
      </dialog>`;
  }
}
register('gpc-color-ramp-editor', ColorRampEditor);
