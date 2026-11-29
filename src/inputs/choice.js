import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { register } from '../shared.js';
import { InputField, optionsOf } from './field.js';

class SwitchField extends InputField {
  static styles = [
    InputField.styles,
    css`
      .switch {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 28px;
      }
      .caption {
        flex: 1;
      }
      .switch .caption gpc-field-label {
        color: inherit;
        font-size: 1em;
      }
      input[type='checkbox'] {
        appearance: none;
        flex: none;
        position: relative;
        width: 34px;
        height: 20px;
        padding: 0;
        margin: 0;
        border-radius: 999px;
        border: 1px solid var(--pc-line);
        background: var(--pc-soft);
        cursor: pointer;
        transition: background-color 0.18s, border-color 0.18s;
      }
      input::after {
        content: '';
        position: absolute;
        width: 14px;
        height: 14px;
        top: 2px;
        left: 2px;
        border-radius: 50%;
        background: var(--pc-muted);
        transition: transform 0.18s, background-color 0.18s;
      }
      input:checked {
        background: var(--pc-accent);
        border-color: var(--pc-accent);
      }
      input:checked::after {
        transform: translateX(14px);
        background: var(--pc-bg);
      }
      @media (pointer: coarse) {
        .switch,
        .caption label {
          min-height: 44px;
          align-content: center;
        }
      }
    `
  ];
  render() {
    const { label, value, disabled, onChange } = this.config;
    return html`<div class="switch">
      ${this.caption('布尔开关')}<input
        id="input"
        type="checkbox"
        aria-label=${label ?? ''}
        .checked=${live(Boolean(value))}
        ?disabled=${disabled}
        @change=${(e) => {
          onChange?.(e.target.checked);
          this.requestUpdate();
        }}
      />
    </div>`;
  }
}

function splitOptionLabel(text) {
  const raw = String(text ?? '');
  const m = raw.match(/^(.+?)\s*[（(]([^()（）]+)[）)]$/);
  return m ? { main: m[1].trim(), sub: m[2].trim() } : { main: raw, sub: '' };
}

class SelectField extends InputField {
  static properties = {
    open: { state: true },
    activeIndex: { state: true }
  };
  static styles = [
    InputField.styles,
    css`
      .select {
        position: relative;
        display: block;
        min-width: 0;
      }
      .trigger {
        width: 100%;
        height: 30px;
        min-height: 30px;
        padding: 0 26px 0 8px;
        display: flex;
        align-items: center;
        gap: 6px;
        border: 1px solid var(--pc-line);
        border-radius: 7px;
        background: var(--pc-bg);
        color: inherit;
        text-align: left;
        user-select: none;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      .select:hover:not([data-disabled]) .trigger {
        border-color: color-mix(in srgb, var(--pc-line) 65%, currentColor);
      }
      .select[data-open] .trigger,
      .select:focus-within .trigger {
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .select[data-disabled] .trigger {
        opacity: 0.48;
      }
      .name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13px;
        line-height: 1.25;
      }
      .sample {
        flex: none;
        width: 17px;
        border-top: 2px solid currentColor;
      }
      .chev {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: 13px;
        height: 13px;
        color: var(--pc-muted);
        pointer-events: none;
        transition: transform 140ms ease;
      }
      .select[data-open] .chev {
        transform: translateY(-50%) rotate(180deg);
      }
      select.native-proxy {
        position: absolute;
        inset: 0;
        z-index: 1;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        opacity: 0;
        cursor: pointer;
        appearance: none;
        -webkit-appearance: none;
      }
      select.native-proxy:disabled {
        cursor: default;
      }
      ::slotted(select) {
        height: 30px;
        padding-inline-end: 26px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        appearance: none;
        -webkit-appearance: none;
      }
      .popover {
        margin: 0;
        padding: 4px;
        position: fixed;
        inset: auto;
        min-width: 140px;
        max-width: min(296px, calc(100vw - 16px));
        max-height: min(260px, calc(100vh - 24px));
        overflow: auto;
        border: 1px solid var(--pc-line);
        border-radius: 10px;
        background: var(--pc-bg);
        color: inherit;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
      }
      .popover:not(:popover-open) {
        display: none;
      }
      .popover:popover-open {
        display: grid;
        gap: 2px;
      }
      .opt {
        display: flex;
        align-items: center;
        gap: 7px;
        width: 100%;
        min-height: 28px;
        padding: 5px 8px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: inherit;
        text-align: left;
        font-size: 12.5px;
        line-height: 1.3;
      }
      .opt:hover:enabled,
      .opt[data-active] {
        background: var(--pc-soft);
      }
      .opt[aria-selected='true'] {
        background: var(--pc-tint);
        color: var(--pc-accent);
        font-weight: 500;
      }
      .opt-main {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .opt-sub {
        flex: none;
        font-size: 11px;
        color: var(--pc-muted);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      }
      .opt[aria-selected='true'] .opt-sub {
        color: color-mix(in srgb, var(--pc-accent) 75%, var(--pc-muted));
      }
      .opt-check {
        flex: none;
        width: 13px;
        height: 13px;
        stroke: currentColor;
        fill: none;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      @media (pointer: coarse) {
        .trigger,
        ::slotted(select) {
          height: auto;
          min-height: 44px;
        }
        .opt {
          min-height: 40px;
        }
      }
    `
  ];
  constructor() {
    super();
    this.open = false;
    this.activeIndex = -1;
    this.onDocPointer = (e) => {
      if (!this.open) return;
      if (!e.composedPath().includes(this)) this.closePopover(false);
    };
    this.onDocKey = (e) => {
      if (!this.open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.closePopover(true);
      }
    };
    this.onReposition = () => {
      if (this.open) this.positionPopover();
    };
  }
  disconnectedCallback() {
    this.closePopover(false);
    super.disconnectedCallback();
  }
  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) this.closePopover(false);
  }
  updated() {
    if (this.querySelector('select')) return;
    const select = this.renderRoot.querySelector('select.native-proxy');
    if (select && select.value !== String(this.config.value ?? '')) select.value = this.config.value ?? '';
  }
  positionPopover() {
    const trig = this.renderRoot.querySelector('.trigger');
    const pop = this.renderRoot.querySelector('.popover');
    if (!trig || !pop) return;
    const r = trig.getBoundingClientRect();
    const minW = Math.max(r.width, 148);
    pop.style.minWidth = `${minW}px`;
    const pw = Math.max(pop.offsetWidth || minW, minW);
    const ph = pop.offsetHeight || 160;
    let bounds = null;
    for (let cur = this; cur; ) {
      if (cur instanceof Element && cur.matches('.workbench-panel, [data-gpc-panel], aside')) {
        const b = cur.getBoundingClientRect();
        if (b.width >= pw + 12) {
          bounds = b;
          break;
        }
      }
      const root = cur.getRootNode?.();
      cur = cur.parentElement || (root instanceof ShadowRoot ? root.host : null);
    }
    const minLeft = bounds ? Math.max(8, bounds.left + 8) : 8;
    const maxLeft = bounds ? Math.min(window.innerWidth - pw - 8, bounds.right - pw - 8) : window.innerWidth - pw - 8;
    const left = Math.max(minLeft, Math.min(r.left, Math.max(minLeft, maxLeft)));
    const top = r.bottom + 4 + ph <= window.innerHeight - 8 ? r.bottom + 4 : Math.max(8, r.top - ph - 4);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }
  async openPopover() {
    if (this.open || this.config.disabled || this.querySelector('select')) return;
    const list = optionsOf(this.config.options);
    const current = String(this.config.value ?? '');
    const curIdx = list.findIndex((o) => String(o.value) === current && !o.disabled);
    this.activeIndex = curIdx >= 0 ? curIdx : list.findIndex((o) => !o.disabled);
    this.open = true;
    await this.updateComplete;
    const pop = this.renderRoot.querySelector('.popover');
    if (pop && !pop.matches(':popover-open')) {
      try {
        pop.showPopover();
      } catch {}
    }
    this.positionPopover();
    this.renderRoot.querySelector('.opt[aria-selected="true"], .opt[data-active]')?.scrollIntoView({ block: 'nearest' });
    window.addEventListener('pointerdown', this.onDocPointer, true);
    window.addEventListener('keydown', this.onDocKey, true);
    window.addEventListener('resize', this.onReposition);
    window.addEventListener('scroll', this.onReposition, true);
  }
  closePopover(restoreFocus = false) {
    window.removeEventListener('pointerdown', this.onDocPointer, true);
    window.removeEventListener('keydown', this.onDocKey, true);
    window.removeEventListener('resize', this.onReposition);
    window.removeEventListener('scroll', this.onReposition, true);
    const pop = this.renderRoot?.querySelector('.popover');
    if (pop?.matches(':popover-open')) {
      try {
        pop.hidePopover();
      } catch {}
    }
    const wasOpen = this.open;
    this.open = false;
    this.activeIndex = -1;
    if (wasOpen && restoreFocus) {
      this.renderRoot?.querySelector('select.native-proxy')?.focus({ preventScroll: true });
    }
  }
  chooseOption(val) {
    const select = this.renderRoot.querySelector('select.native-proxy');
    if (select) select.value = String(val);
    this.closePopover(true);
    this.config.onChange?.(String(val));
    this.requestUpdate();
  }
  moveActive(delta) {
    const list = optionsOf(this.config.options);
    if (!list.length) return;
    let idx = this.activeIndex;
    for (let step = 0; step < list.length; step++) {
      idx = (idx + delta + list.length) % list.length;
      if (!list[idx].disabled) {
        this.activeIndex = idx;
        this.updateComplete.then(() =>
          this.renderRoot.querySelector('.opt[data-active]')?.scrollIntoView({ block: 'nearest' })
        );
        return;
      }
    }
  }
  render() {
    const { label, value, disabled, options, onChange, lineSample } = this.config;
    const slotted = Boolean(this.querySelector('select'));
    const list = optionsOf(options);
    const strVal = String(value ?? '');
    const selected = list.find((o) => String(o.value) === strVal) ?? list[0];
    const currentLabel = selected?.label ?? strVal;
    const hasSample = Boolean(lineSample && ['solid', 'dashed', 'dotted'].includes(strVal));
    return html`<div class="field">
      ${this.caption('枚举下拉')}
      <div class="select" ?data-open=${this.open} ?data-disabled=${disabled}>
        <slot @slotchange=${() => this.requestUpdate()}></slot>${slotted
          ? html`<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path d="M4.5 6.5 8 10l3.5-3.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>`
          : html`<div class="trigger" aria-hidden="true" title=${currentLabel}>
                ${hasSample ? html`<span class="sample" style=${'border-top-style:' + strVal}></span>` : nothing}
                <span class="name">${currentLabel}</span>
              </div>
              <select
                class="native-proxy"
                id="input"
                aria-label=${label ?? ''}
                aria-expanded=${String(this.open)}
                ?disabled=${disabled}
                @mousedown=${(e) => {
                  if (e.button !== 0 || disabled) return;
                  e.preventDefault();
                  e.currentTarget.focus({ preventScroll: true });
                  if (this.open) this.closePopover(false);
                  else this.openPopover();
                }}
                @keydown=${(e) => {
                  if (disabled) return;
                  if (this.open) {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      this.moveActive(1);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      this.moveActive(-1);
                    } else if (e.key === 'Home') {
                      e.preventDefault();
                      this.activeIndex = list.findIndex((o) => !o.disabled);
                    } else if (e.key === 'End') {
                      e.preventDefault();
                      for (let i = list.length - 1; i >= 0; i--) {
                        if (!list[i].disabled) {
                          this.activeIndex = i;
                          break;
                        }
                      }
                    } else if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const hit = list[this.activeIndex];
                      if (hit && !hit.disabled) this.chooseOption(hit.value);
                    } else if (e.key === 'Tab') {
                      this.closePopover(false);
                    }
                  } else if ([' ', 'Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
                    e.preventDefault();
                    this.openPopover();
                  }
                }}
                @change=${(e) => {
                  onChange?.(e.target.value);
                  this.requestUpdate();
                }}
              >
                ${list.map((o) => html`<option value=${o.value} ?disabled=${o.disabled}>${o.label}</option>`)}
              </select>
              <svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M4.5 6.5 8 10l3.5-3.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              ${this.open
                ? html`<div class="popover" popover="manual" role="listbox" aria-label=${label ? label + '选项' : '选项列表'}>
                    ${list.map((o, i) => {
                      const isSel = String(o.value) === strVal;
                      const { main, sub } = splitOptionLabel(o.label);
                      const optSample = Boolean(lineSample && ['solid', 'dashed', 'dotted'].includes(String(o.value)));
                      return html`<button
                        type="button"
                        class="opt"
                        role="option"
                        aria-selected=${String(isSel)}
                        ?data-active=${i === this.activeIndex}
                        ?disabled=${o.disabled}
                        @pointerenter=${() => {
                          if (!o.disabled) this.activeIndex = i;
                        }}
                        @mousedown=${(e) => e.preventDefault()}
                        @click=${() => {
                          if (!o.disabled) this.chooseOption(o.value);
                        }}
                      >
                        ${optSample ? html`<span class="sample" style=${'border-top-style:' + o.value} aria-hidden="true"></span>` : nothing}
                        <span class="opt-main">${main}</span>
                        ${sub ? html`<span class="opt-sub">${sub}</span>` : nothing}
                        ${isSel
                          ? html`<svg class="opt-check" viewBox="0 0 16 16" aria-hidden="true">
                              <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                            </svg>`
                          : nothing}
                      </button>`;
                    })}
                  </div>`
                : nothing}`}
      </div>
    </div>`;
  }
}

class SegmentsField extends InputField {
  static styles = [
    InputField.styles,
    css`
      .segments {
        display: flex;
        flex-wrap: wrap;
        gap: 2px;
        min-height: 30px;
        padding: 2px;
        border: 1px solid var(--pc-line);
        border-radius: 7px;
        background: var(--pc-soft);
      }
      .segments label {
        display: grid;
        flex: 1 1 auto;
        position: relative;
        min-width: 0;
        text-align: center;
      }
      .segments input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }
      .segments span {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 5px;
        padding: 2px 6px;
        color: var(--pc-muted);
        transition: background-color 0.15s, color 0.15s, box-shadow 0.15s;
      }
      .segments input:checked + span {
        color: var(--pc-accent);
        background: var(--pc-bg);
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
      }
      .segments input:focus-visible + span {
        outline: 2px solid var(--pc-accent);
        outline-offset: -2px;
      }
      .segments input:disabled + span {
        opacity: 0.5;
      }
      @media (pointer: coarse) {
        .segments span {
          min-height: 40px;
        }
      }
    `
  ];
  render() {
    const { label, value, disabled, onChange, options, hint } = this.config;
    return html`<div class="field">
      ${this.caption('分段单选', this.config.onReset, this.focusChoice)}
      <div class="segments" role="radiogroup" aria-label=${label ?? ''} aria-disabled=${Boolean(disabled)}>
        ${optionsOf(options).map(
          (o) =>
            html`<label
              ><input
                type="radio"
                name="choice"
                value=${o.value}
                ?disabled=${disabled || o.disabled}
                .checked=${live(o.value === value)}
                @change=${(e) => {
                  if (e.target.checked) onChange?.(o.value);
                  this.requestUpdate();
                }}
              /><span>${o.label}</span></label
            >`
        )}
      </div>
      ${hint ? html`<span class="hint">${hint}</span>` : nothing}
    </div>`;
  }
  focusChoice() {
    const radio = this.renderRoot.querySelector('input:enabled:checked') ?? this.renderRoot.querySelector('input:enabled');
    radio?.focus();
  }
}
register('gpc-switch', SwitchField);
register('gpc-select', SelectField);
register('gpc-segments', SegmentsField);
