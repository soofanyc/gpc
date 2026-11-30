import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, chip, register } from '../../shared.js';
import { readColor, withAlpha, fromHsv, hsv } from '../shared/value.js';
import { colorInputStyles } from './color-input-styles.js';
import { icon } from '../shared/icons.js';

const presets = ['#35877e', '#6783bb', '#aa77a4', '#ad690e', '#ae7064'];
const recent = new WeakMap();
const clamp = (n) => Math.max(0, Math.min(1, n));

/** Single color field. With confirm:true, gestures preview until Done and dismissal releases the preview. */
class ColorInput extends PanelControl {
  static styles = [PanelControl.styles, colorInputStyles];
  draft = null;
  fieldText = null;
  error = '';
  get format() { return this.config.format || 'hex'; }
  parse(text, format = this.format) {
    const context = this.config.colorContext || this;
    return readColor(text, format, context, Boolean(this.config.colorContext));
  }
  paint(parsed) {
    if (this.config.colorContext && /var\(|currentcolor/i.test(parsed.value))
      return withAlpha({ ...parsed, value: parsed.hex }, parsed.alpha);
    return parsed.value;
  }
  /** Whether the inline field and open picker contain valid input. */
  get valid() {
    return !this.draft?.error && (this.fieldText === null || Boolean(this.parse(this.fieldText)));
  }
  updated() {
    const valid = this.valid;
    if (valid !== this.lastValid) this.config.onValidityChange?.(valid);
    this.lastValid = valid;
  }
  get invalidMessage() {
    return this.format === 'css' ? '请输入有效的 CSS 颜色或主题变量。' : '请输入三位或六位 HEX，例如 #35877e。';
  }
  configChanged(old, cfg) {
    const d = this.draft;
    const rebind = old.label !== cfg.label || old.format !== cfg.format || old.scope !== cfg.scope ||
      old.disabled !== cfg.disabled || old.colorContext !== cfg.colorContext;
    const valueChanged = old.value !== cfg.value;
    const paintChanged = old.previewFill !== cfg.previewFill;
    if (!rebind && !valueChanged && !paintChanged) return;
    if (!rebind && d && (cfg.value === d.accepted || this.format === 'hex' && this.parse(cfg.value)?.value === d.accepted) &&
        (valueChanged || d.previewed)) return;
    this.clearDraft();
    if (rebind) this.releasePreview(d, old);
  }
  /** Cancel an inline edit or pending picker preview before the host resets this field. */
  cancelDraft() {
    if (this.fieldText === null && !this.draft && !this.error) return;
    const draft = this.draft;
    this.clearDraft();
    this.releasePreview(draft);
    this.requestUpdate();
  }
  clearDraft() {
    this.fieldText = null;
    this.error = '';
    if (!this.draft) return;
    this.detach();
    this.renderRoot.querySelector('.picker')?.hidePopover();
  }
  disconnectedCallback() {
    const draft = this.draft;
    this.detach();
    if (this.config.confirm) this.releasePreview(draft);
    super.disconnectedCallback();
  }
  detach() {
    this.listeners?.abort();
    this.draft = null;
    this.requestUpdate();
  }
  open() {
    if (this.draft) { this.close(Boolean(this.config.confirm)); return; }
    const { value, previewFill } = this.config;
    let original = this.parse(value);
    if (!original && value && this.format === 'css' && this.config.colorContext && previewFill) {
      const rendered = this.parse(previewFill);
      if (rendered) original = { ...rendered, value };
    }
    const parsed = original || this.parse(this.config.initialColor) || this.parse('#5470c6');
    const style = getComputedStyle(this);
    const theme = [...new Set(['--text-link','--color-success','--color-warning','--color-error','--text-body','--bg-card']
      .map(token => readColor(style.getPropertyValue(token), 'css', this)?.hex).filter(Boolean))];
    const swatches = [...new Set(this.config.swatches || [])].filter(c => this.parse(c, 'css'));
    this.draft = {
      original:value, originalPaint:previewFill || (original && this.paint(original)) || 'transparent',
      initial:parsed, accepted:value, restore:this.config.onRestore,
      parsed, text:parsed.value, ...hsv(parsed.hex), error:'', swatches, theme, source:swatches.length ? 'context' : 'presets'
    };
    this.requestUpdate();
    this.updateComplete.then(() => {
      if (!this.draft || !this.isConnected) return;
      const dialog = this.renderRoot.querySelector('.picker');
      dialog.showPopover();
      this.position();
      this.listeners = new AbortController();
      window.addEventListener('resize', this.position, { signal:this.listeners.signal });
      window.addEventListener('scroll', this.position, { capture:true, signal:this.listeners.signal });
      dialog.querySelector('.plane').focus({ preventScroll:true });
    });
  }
  position = () => {
    if (!this.draft) return;
    const dialog = this.renderRoot.querySelector('.picker');
    const anchor = this.renderRoot.querySelector('.field').getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    dialog.style.left = Math.max(6, Math.min(anchor.left, innerWidth - box.width - 6)) + 'px';
    const below = anchor.bottom + 5, above = anchor.top - box.height - 5;
    const top = below + box.height <= innerHeight - 6 || above < 6 ? below : above;
    dialog.style.top = Math.max(6, Math.min(top, innerHeight - box.height - 6)) + 'px';
  };
  releasePreview(d = this.draft, owner = this.config) {
    if (!d?.previewed) return;
    d.previewed = false;
    owner.onPreview?.(d.accepted);
  }
  showParsed(parsed) {
    const d = this.draft, next = hsv(parsed.hex);
    if (!next.s) next.h = d.h;
    Object.assign(d, next, { parsed, text:parsed.value, error:'', pending:false });
    this.requestUpdate();
  }
  restore() {
    const d = this.draft;
    if (!d) return;
    this.releasePreview();
    const changed = d.accepted !== d.original;
    d.accepted = d.original;
    this.showParsed(d.initial);
    if (changed) {
      if (d.restore) d.restore();
      else if (d.original == null && this.config.onReset) this.config.onReset();
      else this.config.onChange?.(d.original);
    }
  }
  finish(revert = false) {
    const d = this.draft;
    if (!d) return;
    if (revert) this.restore();
    else if (d.pending && !d.error) this.accept();
    else this.releasePreview();
    if (!revert && d.accepted != null && d.accepted !== d.original) {
      const colors = recent.get(this.ownerDocument) || [];
      const hex = this.parse(d.accepted)?.hex;
      if (hex) recent.set(this.ownerDocument, [hex, ...colors.filter(c => c !== hex)].slice(0, 8));
    }
    this.detach();
  }
  close(revert = false) {
    this.finish(revert);
    this.renderRoot.querySelector('.picker')?.hidePopover();
  }
  accept(final = false) {
    const d = this.draft;
    if (!d || d.error) return;
    if (this.config.confirm && final !== true) return;
    this.releasePreview();
    d.pending = false;
    const value = d.parsed.value;
    if (value !== d.accepted) {
      d.accepted = value;
      this.config.onChange?.(value);
    }
  }
  setDraft(text, syncPlane = true, preview = true) {
    const d = this.draft;
    if (!d) return;
    const parsed = this.parse(text);
    d.text = text;
    d.pending = true;
    d.error = parsed ? '' : this.invalidMessage;
    if (parsed) {
      d.parsed = parsed;
      if (syncPlane) {
        const next = hsv(parsed.hex);
        if (!next.s) next.h = d.h;
        Object.assign(d, next);
      }
      if ((preview || this.config.confirm) && this.config.onPreview) {
        d.previewed = true;
        this.config.onPreview(parsed.value);
      }
    }
    this.requestUpdate();
  }
  applyHSV(preview = true) {
    const d = this.draft, hex = fromHsv(d);
    this.setDraft(withAlpha({ hex, value:hex }, d.parsed.alpha), false, preview);
  }
  planeAt(e) {
    const box = e.currentTarget.getBoundingClientRect();
    if (!(box.width > 0 && box.height > 0)) return;
    this.draft.s = clamp((e.clientX - box.left) / box.width);
    this.draft.v = 1 - clamp((e.clientY - box.top) / box.height);
    this.applyHSV();
  }
  cancelGesture() {
    const d = this.draft;
    if (!d) return;
    this.releasePreview();
    this.showParsed(this.parse(d.accepted) || d.initial);
  }
  commitText() {
    if (this.fieldText === null) return;
    const parsed = this.parse(this.fieldText);
    this.error = parsed ? '' : this.invalidMessage;
    if (parsed) {
      this.fieldText = null;
      if (parsed.value !== this.config.value) this.config.onChange?.(parsed.value);
    }
    this.requestUpdate();
  }
  setAlpha(event) {
    const n = event.target.valueAsNumber;
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      this.draft.pending = true;
      this.draft.error = '不透明度应在 0 至 100 之间。';
      this.requestUpdate();
      return;
    }
    this.setDraft(withAlpha(this.draft.parsed, n));
  }
  finishInput(e) {
    if (!this.draft?.pending || e.type === 'keydown' && (e.key !== 'Enter' || e.isComposing)) return;
    if (e.type === 'keydown') e.preventDefault();
    this.accept();
  }
  palette(d) {
    const colors = d.source === 'recent' ? recent.get(this.ownerDocument) || [] : d.source === 'context' ? d.swatches : d.theme.length ? d.theme : presets;
    const tabs = [
      ...(d.swatches.length ? [['context', this.config.swatchLabel || '本图']] : []),
      ['presets', d.theme.length ? '主题' : '预设'],
      ['recent', '最近']
    ];
    return html`<div class="palette">
      <div class="source-tabs" role="tablist" aria-label="快捷色来源">${tabs.map(([id, text]) => html`
        <button type="button" role="tab" class="source-tab" aria-selected=${d.source === id}
          @click=${() => { d.source = id; this.requestUpdate(); }}>${text}</button>`)}
      </div>
      ${colors.length ? html`<div class="choices" role="group" aria-label="快捷颜色">${colors.map(c => {
        const paint = this.parse(c, 'css');
        if (!paint) return nothing;
        const selected = paint.hex === d.parsed.hex;
        return html`<button class="quick" type="button" aria-label=${'使用 ' + c} title=${c} aria-pressed=${selected}
          @click=${() => {
            const value = this.format === 'css' ? withAlpha(paint, d.parsed.alpha) : paint.hex;
            this.setDraft(value, true, false);
            this.accept();
          }}><span class="chip checker"><i style=${'background:' + this.paint(paint)}></i></span></button>`;
      })}</div>` : html`<small>暂无最近用色</small>`}
    </div>`;
  }
  renderPicker() {
    const d = this.draft;
    if (!d) return nothing;
    const alpha = this.format === 'css' && !this.config.hideOpacity;
    return html`<div class="column">
      <div class="heading"><h3>${this.config.label || '颜色'}</h3>
        <button type="button" class="close" aria-label="关闭取色器" title=${this.config.confirm ? '取消取色' : '关闭 (Esc 恢复原色)'} @click=${() => this.close(Boolean(this.config.confirm))}>${icon('close')}</button></div>
      <button class="plane" type="button"
        aria-label=${`饱和度 ${Math.round(d.s * 100)}%，明度 ${Math.round(d.v * 100)}%，方向键调节`}
        style=${`--hue:hsl(${d.h} 100% 50%)`}
        @pointerdown=${e => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); this.planeAt(e); } }}
        @pointermove=${e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) this.planeAt(e); }}
        @pointerup=${e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) this.accept(); }}
        @pointercancel=${this.cancelGesture}
        @keydown=${e => {
          const delta = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,1], ArrowDown:[0,-1]}[e.key];
          if (!delta) return;
          e.preventDefault();
          const step = e.shiftKey ? 0.1 : 0.01;
          d.s = clamp(d.s + delta[0]*step); d.v = clamp(d.v + delta[1]*step);
          this.applyHSV(false); this.accept();
        }}>
        <i class="marker" style=${`left:clamp(7px,${d.s*100}%,calc(100% - 7px));top:clamp(7px,${(1-d.v)*100}%,calc(100% - 7px));background:${d.parsed.hex}`}></i>
      </button>
      <div class="controls-row">
        <div class="compare-split checker" title="左：原色（点击恢复） / 右：当前色">
          <button type="button" class="original" aria-label="恢复打开时的原色" @click=${this.restore}><i style=${'background:' + d.originalPaint}></i></button>
          <span class="current" aria-hidden="true"><i style=${'background:' + this.paint(d.parsed)}></i></span>
        </div>
        <div class="tracks">
          <label class="track hue-track"><input class="hue" aria-label="色相" type="range" min="0" max="359" style=${`--thumb:hsl(${d.h} 100% 50%)`}
            .value=${String(Math.round(d.h) % 360)} @input=${e => { d.h = e.target.valueAsNumber; this.applyHSV(); }}
            @change=${this.accept} @pointercancel=${this.cancelGesture} /></label>
          ${alpha ? html`<label class="track alpha-track" style=${`--ink-color:${d.parsed.hex};--thumb:${d.parsed.hex}`}>
            <input type="range" aria-label="不透明度滑块" min="0" max="100" step="any" .value=${String(d.parsed.alpha)}
            @input=${this.setAlpha} @change=${this.accept} @pointercancel=${this.cancelGesture} /></label>` : nothing}
        </div>
      </div>
      <div class="numbers">
        <input class="raw mono" aria-label="取色器色值" spellcheck="false"
          .value=${live(d.text)} aria-invalid=${Boolean(d.error && d.error === this.invalidMessage)}
          @input=${e => this.setDraft(e.target.value)} @keydown=${this.finishInput} @blur=${this.finishInput} />
        ${alpha ? html`<div class="percent"><input class="alpha mono" type="number" aria-label="不透明度数值"
          step="any" min="0" max="100" .value=${String(d.parsed.alpha)} aria-invalid=${Boolean(d.error && d.error !== this.invalidMessage)}
          @input=${this.setAlpha} @keydown=${this.finishInput} @blur=${this.finishInput} /><span>%</span></div>` : nothing}
      </div>
      ${d.error ? html`<small class="error" role="alert">${d.error}</small>` : nothing}
      ${this.palette(d)}
      ${this.config.confirm ? html`<footer class="picker-actions">
        <button type="button" @click=${()=>this.close(true)}>取消</button>
        <button type="button" class="primary" ?disabled=${Boolean(d.error)} @click=${()=>{
          this.accept(true); this.close(); this.renderRoot.querySelector('.field button').focus({preventScroll:true});
        }}>完成</button>
      </footer>` : nothing}
    </div>`;
  }
  render() {
    const { value = '', label = '颜色', previewFill, disabled, swatchOnly } = this.config;
    const visible = this.draft ? this.paint(this.draft.parsed) : previewFill || value;
    const hasSlottedValue = Boolean(this.querySelector(':scope > [slot="value"]'));
    const pureSwatch = Boolean(swatchOnly && !hasSlottedValue);
    return html`<div class="column">
      ${swatchOnly || this.hasAttribute('compact') ? nothing : this.heading()}
      <div class=${'field' + (pureSwatch ? ' swatch-only' : '')}><button type="button" ?disabled=${disabled} aria-label=${label + '取色'} aria-haspopup="dialog"
        aria-expanded=${Boolean(this.draft)} @click=${this.open}>${chip(visible)}</button>
        <slot name="value" @slotchange=${() => this.requestUpdate()}></slot>
        ${hasSlottedValue || swatchOnly ? nothing : previewFill && !value ? html`<button type="button" ?disabled=${disabled} @click=${this.open}>改为单色</button>` :
          html`<input class="mono" spellcheck="false" aria-label=${label} placeholder=${this.config.placeholder ?? ''}
            aria-invalid=${Boolean(this.error)} ?disabled=${disabled} .value=${live(this.fieldText ?? this.draft?.parsed.value ?? value)}
            @input=${e => { this.fieldText = e.target.value; this.error = ''; this.requestUpdate(); }}
            @change=${this.commitText} @keydown=${e => {
              if (e.key === 'Enter' && !e.isComposing) e.target.blur();
              if (e.key === 'Escape' && !e.isComposing && (this.fieldText !== null || this.error)) {
                e.preventDefault();
                e.stopPropagation();
                this.fieldText = null;
                this.error = '';
                this.requestUpdate();
              }
            }} />`}
        <slot name="end"></slot>
      </div>${this.error ? html`<small class="error" role="alert">${this.error}</small>` : nothing}</div>
      <div class="picker" popover="auto" role="dialog" aria-label=${label + '取色器'}
        @keydown=${e => {
          if (e.key !== 'Escape' || e.isComposing) return;
          e.preventDefault(); e.stopPropagation();
          this.close(true);
          this.renderRoot.querySelector('.field button')?.focus({preventScroll:true});
        }} @beforetoggle=${e => { if (e.newState === 'closed') this.finish(Boolean(this.config.confirm)); }}>${this.renderPicker()}</div>`;
  }
}
register('gpc-color', ColorInput);
