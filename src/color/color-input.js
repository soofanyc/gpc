import { html, css, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, chip, register } from '../shared.js';
import { readColor, withAlpha, fromHsv, hsv } from './value.js';

const swatches = ['#35877e', '#6783bb', '#aa77a4', '#ad690e', '#ae7064'];
const clamp = (n) => Math.max(0, Math.min(1, n));

/** Single color input. The host chooses HEX or CSS, owns the final value and optional preview. */
class ColorInput extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .field {
        display: flex;
        align-items: center;
        min-width: 0;
        gap: 5px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
        padding: 3px;
      }
      .field:focus-within {
        border-color: var(--pc-accent);
      }
      .field input {
        width: 100%;
        border: 0;
        padding: 2px 3px;
        background: transparent;
      }
      .field button {
        display: grid;
        place-items: center;
        padding: 0;
        border: 0;
        background: none;
      }
      .picker {
        position: fixed;
        inset: auto;
        margin: 0;
        z-index: 10;
        width: min(282px, calc(100vw - 12px));
        max-height: calc(100vh - 12px);
        overflow: auto;
        padding: 12px;
        background: linear-gradient(var(--pc-bg), var(--pc-bg)),
          linear-gradient(var(--pc-soft), var(--pc-soft)), Canvas;
        color: inherit;
        border: 1px solid var(--pc-line);
        border-radius: 10px;
        box-shadow: 0 6px 24px #1113;
      }
      .picker h3 {
        font-size: 1em;
        margin: 0;
      }
      .plane {
        position: relative;
        display: block;
        height: 100px;
        width: 100%;
        touch-action: none;
        cursor: crosshair;
        border: 0;
        background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent),
          var(--hue);
      }
      .plane:hover:enabled {
        background-color: var(--hue);
      }
      .marker {
        position: absolute;
        width: 13px;
        height: 13px;
        transform: translate(-50%, -50%);
        border-radius: 100%;
        border: 2px solid white;
        box-shadow: 0 0 0 1px #0008;
        pointer-events: none;
      }
      .hue {
        appearance: none;
        height: 10px;
        border-radius: 5px;
        background: linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red);
      }
      .hue::-webkit-slider-thumb {
        appearance: none;
        width: 12px;
        height: 16px;
        border-radius: 5px;
        background: transparent;
        border: 2px solid white;
        box-shadow: 0 0 0 1px #0007;
      }
      .pair {
        display: flex;
        width: 30px;
      }
      .pair i {
        width: 50%;
      }
      .quick {
        width: 19px;
        height: 19px;
        border-radius: 100%;
        border: 1px solid var(--pc-line);
        padding: 0;
      }
      .footer {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
      }
      .footer .row {
        gap: 3px;
        flex: 1;
      }
      .apply,
      .apply:hover:enabled {
        background: var(--pc-accent);
        color: var(--pc-bg);
      }
      .alpha {
        flex: 0 0 68px;
      }
      .raw {
        flex: 1;
        width: 0;
      }
      @media (pointer: coarse) {
        .footer .row {
          flex-basis: 100%;
        }
        .quick {
          width: 39px;
          border-radius: 8px;
        }
      }
    `
  ];
  draft = null;
  fieldText = null;
  error = '';
  get format() {
    return this.config.format || 'hex';
  }
  parse(text, format = this.format) {
    const context = this.config.colorContext || this;
    return readColor(text, format, context, Boolean(this.config.colorContext));
  }
  paint(parsed) {
    if (this.config.colorContext && /var\(|currentcolor/i.test(parsed.value))
      return withAlpha({ ...parsed, value: parsed.hex }, parsed.alpha);
    return parsed.value;
  }
  /** Whether the current inline text and any open picker draft can be applied. */
  get valid() {
    return !this.draft?.error && (this.fieldText === null || Boolean(this.parse(this.fieldText)));
  }
  updated() {
    if (!this.config.onValidityChange) return;
    const valid = this.valid;
    if (valid !== this.lastValid) this.config.onValidityChange(valid);
    this.lastValid = valid;
  }
  get invalidMessage() {
    return this.format === 'css'
      ? '请输入有效的 CSS 颜色或主题变量。'
      : '请输入三位或六位 HEX，例如 #35877e。';
  }
  willUpdate(changed) {
    const previous = changed.get('config');
    if (!previous) return;
    const rebind = previous.label !== this.config.label || previous.format !== this.config.format ||
      previous.previewFill !== this.config.previewFill || previous.disabled !== this.config.disabled ||
      previous.immediate !== this.config.immediate;
    if (!rebind && previous.value !== this.config.value && this.config.immediate) {
      // Keep the caret, shorthand HEX and open picker when the host echoes our own edit.
      const editing = this.draft?.parsed ?? this.parse(this.fieldText);
      const saved = editing && this.parse(this.config.value);
      if (saved && saved.hex === editing.hex && saved.alpha === editing.alpha) return;
    }
    if (rebind || previous.value !== this.config.value) {
      this.fieldText = null;
      this.error = '';
      if (this.draft) {
        this.discard(false);
        this.renderRoot.querySelector('.picker')?.hidePopover();
      }
    }
  }
  disconnectedCallback() {
    this.discard(false);
    super.disconnectedCallback();
  }
  discard(restorePreview = true) {
    const old = this.draft;
    this.draft = null;
    this.listeners?.abort();
    if (restorePreview && old?.previewed) {
      if (this.config.immediate) this.config.onPreview?.(this.config.value);
      else old.onPreview?.(old.original);
    }
    this.requestUpdate();
  }
  open() {
    if (this.draft) {
      this.close();
      return;
    }
    const { value, onPreview } = this.config;
    let original = this.parse(value);
    if (!original && value && this.format === 'css' && this.config.colorContext && this.config.previewFill) {
      const rendered = this.parse(this.config.previewFill);
      if (rendered) original = { ...rendered, value };
    }
    const parsed = original || this.parse(this.config.initialColor) || readColor('#5470c6', 'hex', this);
    this.draft = {
      parsed,
      original: value,
      initial: original?.value ?? null,
      text: parsed.value,
      ...hsv(parsed.hex),
      error: '',
      onPreview
    };
    this.requestUpdate();
    this.updateComplete.then(() => {
      if (!this.draft || !this.isConnected) return;
      const dialog = this.renderRoot.querySelector('.picker');
      dialog.showPopover();
      this.position();
      this.listeners = new AbortController();
      window.addEventListener('resize', this.position, { signal: this.listeners.signal });
      window.addEventListener('scroll', this.position, { capture: true, signal: this.listeners.signal });
      dialog.querySelector('.plane').focus({ preventScroll: true });
    });
  }
  position = () => {
    if (!this.draft) return;
    const dialog = this.renderRoot.querySelector('.picker'),
      anchor = this.renderRoot.querySelector('.field').getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    dialog.style.left = Math.max(6, Math.min(anchor.left, window.innerWidth - box.width - 6)) + 'px';
    const below = anchor.bottom + 5;
    const above = anchor.top - box.height - 5;
    dialog.style.top =
      Math.max(
        6,
        Math.min(
          below + box.height <= window.innerHeight - 6 || above < 6 ? below : above,
          window.innerHeight - box.height - 6
        )
      ) + 'px';
  };
  close(apply = false) {
    const draft = this.draft;
    if (!draft || (apply && draft.error)) return;
    const next = draft.parsed.value;
    // The preview owner first returns to its committed state, then receives exactly one commit.
    this.renderRoot.querySelector('.picker')?.hidePopover();
    if (this.draft) this.discard();
    if (apply && !this.config.immediate && next !== draft.initial) this.config.onChange(next);
  }
  commitLivePicker() {
    const d = this.draft;
    if (!this.config.immediate || !d || d.error) return;
    if (d.previewed) {
      d.previewed = false;
      this.config.onPreview?.(this.config.value);
    }
    if (d.parsed.value !== this.config.value) this.config.onChange(d.parsed.value);
  }
  setDraft(text, syncPlane = true, dragging = false) {
    const d = this.draft;
    const parsed = this.parse(text);
    d.text = text;
    d.error = parsed ? '' : this.invalidMessage;
    if (parsed) {
      d.parsed = parsed;
      if (syncPlane) {
        const next = hsv(parsed.hex);
        if (!next.s) next.h = d.h;
        Object.assign(d, next);
      }
      const preview = this.config.immediate ? this.config.onPreview : d.onPreview;
      if (this.config.immediate && !dragging) this.commitLivePicker();
      else if (preview) {
        d.previewed = true;
        preview(parsed.value);
      }
    }
    this.requestUpdate();
  }
  applyHSV(dragging = false) {
    const d = this.draft,
      hex = fromHsv(d);
    this.setDraft(withAlpha({ hex, value: hex }, d.parsed.alpha), false, dragging);
  }
  planeAt(e) {
    const box = e.currentTarget.getBoundingClientRect();
    this.draft.s = clamp((e.clientX - box.left) / box.width);
    this.draft.v = 1 - clamp((e.clientY - box.top) / box.height);
    this.applyHSV(true);
  }
  commitText() {
    if (this.fieldText === null) return;
    const parsed = this.parse(this.fieldText);
    this.error = parsed ? '' : this.invalidMessage;
    if (parsed) {
      this.fieldText = null;
      if (!this.config.immediate && parsed.value !== this.config.value) this.config.onChange(parsed.value);
    }
    this.requestUpdate();
  }
  renderPicker() {
    const d = this.draft;
    if (!d) return nothing;
    const alpha = (e) => {
      const n = e.target.valueAsNumber;
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        d.error = '不透明度应在 0 至 100 之间。';
        this.requestUpdate();
        return;
      }
      this.setDraft(withAlpha(d.parsed, n), true, e.target.type === 'range');
    };
    return html`<div class="column">
      <div class="heading">
        <h3>${this.hasAttribute('compact') ? '取色器' : this.config.label}</h3>
        <button aria-label="关闭取色器" @click=${() => this.close()}>×</button>
      </div>
      <button
        class="plane"
        aria-label=${`饱和度 ${Math.round(d.s * 100)}%，明度 ${Math.round(d.v * 100)}%，方向键调节`}
        style=${`--hue:hsl(${d.h} 100% 50%)`}
        @pointerdown=${(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          this.planeAt(e);
        }}
        @pointermove=${(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) this.planeAt(e);
        }}
        @pointerup=${this.commitLivePicker}
        @pointercancel=${() => { if (this.config.immediate) this.close(); }}
        @keydown=${(e) => {
          const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[
            e.key
          ];
          if (delta) {
            e.preventDefault();
            const step = e.shiftKey ? 0.1 : 0.01;
            d.s = clamp(d.s + delta[0] * step);
            d.v = clamp(d.v + delta[1] * step);
            this.applyHSV();
          }
        }}
      >
        <i class="marker" style=${`left:${d.s * 100}%;top:${(1 - d.v) * 100}%`}></i>
      </button>
      <div class="row">
        <span class="chip checker pair" aria-label="原色与预览色"
          ><i style=${'background:' + (this.config.previewFill || d.original || 'transparent')}></i
          ><i style=${'background:' + this.paint(d.parsed)}></i
        ></span>
        <input
          class="hue"
          aria-label="色相"
          type="range"
          min="0"
          max="359"
          .value=${String(Math.round(d.h) % 360)}
          @input=${(e) => {
            d.h = e.target.valueAsNumber;
            this.applyHSV(true);
          }}
          @change=${this.commitLivePicker}
        />
      </div>
      <label class="row"
        ><small>${this.format === 'css' ? 'CSS' : 'HEX'}</small
        ><input
          class="raw mono"
          aria-label="取色器色值"
          spellcheck="false"
          .value=${live(d.text)}
          aria-invalid=${Boolean(d.error)}
          @input=${(e) => this.setDraft(e.target.value)}
          @keydown=${(e) => {
            if (e.key === 'Enter') this.close(true);
          }}
      /></label>
      ${this.format === 'css' && !this.config.hideOpacity
        ? html`<div class="row">
            <small>不透明度</small
            ><input
              type="range"
              aria-label="不透明度滑块"
              step="any"
              .value=${String(d.parsed.alpha)}
              @input=${alpha}
              @change=${this.commitLivePicker}
            />
            <input
              class="alpha"
              type="number"
              aria-label="不透明度数值"
              step="any"
              min="0"
              max="100"
              .value=${String(d.parsed.alpha)}
              @input=${alpha}
            />%
          </div>`
        : nothing}
      ${d.error ? html`<small class="error" role="alert">${d.error}</small>` : nothing}
      <div class="footer">
        <div class="row">
          ${(this.config.swatches || swatches).map(
            (c) =>
              html`<button
                class="quick"
                aria-label=${'使用 ' + c}
                style=${'background:' + c}
                @click=${() => {
                  const parsed = readColor(c, this.format, this);
                  if (parsed) this.setDraft(this.format === 'css' ? withAlpha(parsed, d.parsed.alpha) : c);
                }}
              ></button>`
          )}
        </div>
        ${this.config.immediate ? nothing : html`<button @click=${() => this.close()}>取消</button>
          <button class="apply" ?disabled=${Boolean(d.error)} @click=${() => this.close(true)}>应用</button>`}
      </div>
    </div>`;
  }
  render() {
    const { value = '', label = '颜色', previewFill, disabled, swatchOnly } = this.config;
    const visible = this.draft ? this.paint(this.draft.parsed) : previewFill || value;
    return html`<div class="column">
        ${swatchOnly || this.hasAttribute('compact') ? nothing : this.heading()}
        <div class="field">
          <button
            type="button"
            ?disabled=${disabled}
            aria-label=${label + '取色'}
            aria-haspopup="dialog"
            aria-expanded=${Boolean(this.draft)}
            @click=${() => this.open()}
          >
            ${chip(visible)}
          </button>
          ${swatchOnly ? nothing : previewFill && !value
            ? html`<button type="button" ?disabled=${disabled} @click=${() => this.open()}>
                改为单色
              </button>`
            : html`<input
                class="mono"
                spellcheck="false"
                aria-label=${label}
                placeholder=${this.config.placeholder ?? ''}
                aria-invalid=${Boolean(this.error)}
                ?disabled=${disabled}
                .value=${live(this.fieldText ?? this.draft?.parsed.value ?? value)}
                @input=${(e) => {
                  this.fieldText = e.target.value;
                  this.error = '';
                  if (this.config.immediate) {
                    const parsed = this.parse(this.fieldText);
                    if (parsed && parsed.value !== this.config.value) this.config.onChange(parsed.value);
                  }
                  this.requestUpdate();
                }}
                @change=${() => this.commitText()}
                @keydown=${(e) => {
                  if (e.key === 'Enter') e.target.blur();
                  if (e.key === 'Escape') {
                    this.fieldText = null;
                    this.error = '';
                    this.requestUpdate();
                  }
                }}
              />`}
        </div>
        ${this.error ? html`<small class="error" role="alert">${this.error}</small>` : nothing}
      </div>
      <div
        class="picker"
        popover="auto"
        role="dialog"
        aria-label=${label + '取色器'}
        @keydown=${event => {
          if (event.key !== 'Escape' || event.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          this.close();
          this.renderRoot.querySelector('.field button')?.focus({preventScroll:true});
        }}
        @beforetoggle=${(e) => {
          if (e.newState === 'closed' && this.draft) this.discard();
        }}
      >
        ${this.renderPicker()}
      </div>`;
  }
}
register('gpc-color', ColorInput);
