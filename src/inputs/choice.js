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
        background: var(--pc-action-bg);
        border-color: var(--pc-action-border);
      }
      input:checked::after {
        transform: translateX(14px);
        background: var(--pc-action-ink);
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

const nativeSelectValueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const nativeSelectIndexDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');

function readSlottedEntries(select) {
  const entries = [];
  const flat = [];
  for (const child of select.children) {
    if (child.tagName === 'OPTGROUP') {
      entries.push({ kind: 'group', label: child.label });
      for (const opt of child.children) {
        if (opt.tagName !== 'OPTION') continue;
        const item = {
          kind: 'option',
          value: opt.value,
          label: opt.textContent.trim(),
          disabled: child.disabled || opt.disabled,
          index: flat.length
        };
        entries.push(item);
        flat.push(item);
      }
    } else if (child.tagName === 'OPTION') {
      const item = {
        kind: 'option',
        value: child.value,
        label: child.textContent.trim(),
        disabled: child.disabled,
        index: flat.length
      };
      entries.push(item);
      flat.push(item);
    }
  }
  return { entries, flat };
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
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        color: inherit;
        text-align: left;
        user-select: none;
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .select:hover:not([data-disabled]) .trigger {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .select[data-open] .trigger,
      .select:focus-within .trigger {
        background: var(--pc-bg);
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
        position: absolute;
        inset: 0;
        z-index: 1;
        width: 100%;
        height: 100%;
        min-height: 0;
        margin: 0;
        padding: 0;
        border: 0;
        opacity: 0;
        cursor: pointer;
        appearance: none;
        -webkit-appearance: none;
      }
      ::slotted(select:disabled) {
        cursor: default;
      }
      .opt-group {
        padding: 6px 8px 2px;
        font-size: 11px;
        font-weight: 600;
        color: var(--pc-muted);
      }
      .opt-group:not(:first-child) {
        margin-top: 3px;
        border-top: 1px solid var(--pc-line);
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
        background: var(--pc-popup);
        color: inherit;
        box-shadow: var(--pc-shadow-floating);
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
        border-radius: var(--pc-radius);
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
        .trigger {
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
    this._slotted = null;
    this._slottedCleanup = null;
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
  connectedCallback() {
    super.connectedCallback();
    this.syncSlotted();
  }
  disconnectedCallback() {
    this.closePopover(false);
    this.unbindSlotted();
    super.disconnectedCallback();
  }
  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) this.closePopover(false);
  }
  activeSelect() {
    return this.querySelector('select') || this.renderRoot?.querySelector('select.native-proxy');
  }
  currentData() {
    const slotted = this.querySelector('select');
    if (slotted) {
      const { entries, flat } = readSlottedEntries(slotted);
      const strVal = slotted.value ?? '';
      const selected = flat.find((o) => String(o.value) === strVal) ?? flat[slotted.selectedIndex] ?? flat[0];
      return {
        slotted,
        entries,
        flat,
        strVal,
        disabled: Boolean(slotted.disabled || this.config.disabled),
        label: this.config.label || slotted.getAttribute('aria-label') || '',
        currentLabel: selected?.label ?? strVal
      };
    }
    const { label = '', value, disabled, options } = this.config;
    const flat = optionsOf(options).map((o, index) => ({ kind: 'option', ...o, index }));
    const strVal = String(value ?? '');
    const selected = flat.find((o) => String(o.value) === strVal) ?? flat[0];
    return {
      slotted: null,
      entries: flat,
      flat,
      strVal,
      disabled: Boolean(disabled),
      label,
      currentLabel: selected?.label ?? strVal
    };
  }
  handleSelectMouseDown(e) {
    const { disabled } = this.currentData();
    if (e.button !== 0 || disabled) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    if (this.open) this.closePopover(false);
    else this.openPopover();
  }
  handleSelectKeyDown(e) {
    const { disabled, flat } = this.currentData();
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
        this.activeIndex = flat.findIndex((o) => !o.disabled);
      } else if (e.key === 'End') {
        e.preventDefault();
        for (let i = flat.length - 1; i >= 0; i--) {
          if (!flat[i].disabled) {
            this.activeIndex = i;
            break;
          }
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const hit = flat[this.activeIndex];
        if (hit && !hit.disabled) this.chooseOption(hit.value);
      } else if (e.key === 'Tab') {
        this.closePopover(false);
      }
    } else if ([' ', 'Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      this.openPopover();
    }
  }
  unbindSlotted() {
    this._slottedCleanup?.();
    this._slottedCleanup = null;
    this._slotted = null;
  }
  syncSlotted() {
    const sel = this.querySelector('select');
    if (sel === this._slotted) return;
    this.unbindSlotted();
    if (!sel) return;
    this._slotted = sel;
    const onMouseDown = (e) => this.handleSelectMouseDown(e);
    const onKeyDown = (e) => this.handleSelectKeyDown(e);
    const onChange = () => this.requestUpdate();
    sel.addEventListener('mousedown', onMouseDown);
    sel.addEventListener('keydown', onKeyDown);
    sel.addEventListener('change', onChange);
    const observer = new MutationObserver(() => this.requestUpdate());
    observer.observe(sel, { childList: true, subtree: true, attributes: true, characterData: true });
    const hookedValue = nativeSelectValueDesc && !Object.getOwnPropertyDescriptor(sel, 'value');
    const hookedIndex = nativeSelectIndexDesc && !Object.getOwnPropertyDescriptor(sel, 'selectedIndex');
    if (hookedValue) {
      Object.defineProperty(sel, 'value', {
        configurable: true,
        get: () => nativeSelectValueDesc.get.call(sel),
        set: (v) => {
          nativeSelectValueDesc.set.call(sel, v);
          this.requestUpdate();
        }
      });
    }
    if (hookedIndex) {
      Object.defineProperty(sel, 'selectedIndex', {
        configurable: true,
        get: () => nativeSelectIndexDesc.get.call(sel),
        set: (v) => {
          nativeSelectIndexDesc.set.call(sel, v);
          this.requestUpdate();
        }
      });
    }
    this._slottedCleanup = () => {
      observer.disconnect();
      sel.removeEventListener('mousedown', onMouseDown);
      sel.removeEventListener('keydown', onKeyDown);
      sel.removeEventListener('change', onChange);
      if (hookedValue) delete sel.value;
      if (hookedIndex) delete sel.selectedIndex;
    };
  }
  updated() {
    this.syncSlotted();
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
    const { disabled, flat, strVal } = this.currentData();
    if (this.open || disabled || !flat.length) return;
    const curIdx = flat.findIndex((o) => String(o.value) === strVal && !o.disabled);
    this.activeIndex = curIdx >= 0 ? curIdx : flat.findIndex((o) => !o.disabled);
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
      this.activeSelect()?.focus({ preventScroll: true });
    }
  }
  chooseOption(val) {
    const { slotted } = this.currentData();
    const next = String(val);
    if (slotted) {
      nativeSelectValueDesc.set.call(slotted, next);
      this.closePopover(true);
      slotted.dispatchEvent(new Event('input', { bubbles: true }));
      slotted.dispatchEvent(new Event('change', { bubbles: true }));
      this.requestUpdate();
      return;
    }
    const select = this.renderRoot.querySelector('select.native-proxy');
    if (select) select.value = next;
    this.closePopover(true);
    this.config.onChange?.(next);
    this.requestUpdate();
  }
  moveActive(delta) {
    const { flat } = this.currentData();
    if (!flat.length) return;
    let idx = this.activeIndex;
    for (let step = 0; step < flat.length; step++) {
      idx = (idx + delta + flat.length) % flat.length;
      if (!flat[idx].disabled) {
        this.activeIndex = idx;
        this.updateComplete.then(() =>
          this.renderRoot.querySelector('.opt[data-active]')?.scrollIntoView({ block: 'nearest' })
        );
        return;
      }
    }
  }
  render() {
    const { onChange, lineSample } = this.config;
    const { slotted, entries, flat, strVal, disabled, label, currentLabel } = this.currentData();
    const hasSample = Boolean(lineSample && ['solid', 'dashed', 'dotted'].includes(strVal));
    return html`<div class="field">
      ${this.caption('枚举下拉')}
      <div class="select" ?data-open=${this.open} ?data-disabled=${disabled}>
        <div class="trigger" aria-hidden="true" title=${currentLabel}>
          ${hasSample ? html`<span class="sample" style=${'border-top-style:' + strVal}></span>` : nothing}
          <span class="name">${currentLabel}</span>
        </div>
        <slot @slotchange=${() => { this.syncSlotted(); this.requestUpdate(); }}></slot>${slotted
          ? nothing
          : html`<select
              class="native-proxy"
              id="input"
              aria-label=${label}
              aria-expanded=${String(this.open)}
              ?disabled=${disabled}
              @mousedown=${(e) => this.handleSelectMouseDown(e)}
              @keydown=${(e) => this.handleSelectKeyDown(e)}
              @change=${(e) => {
                onChange?.(e.target.value);
                this.requestUpdate();
              }}
            >
              ${flat.map((o) => html`<option value=${o.value} ?disabled=${o.disabled}>${o.label}</option>`)}
            </select>`}
        <svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M4.5 6.5 8 10l3.5-3.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        ${this.open
          ? html`<div class="popover" popover="manual" role="listbox" aria-label=${label ? label + '选项' : '选项列表'}>
              ${entries.map((entry) => {
                if (entry.kind === 'group') {
                  return html`<div class="opt-group" role="presentation">${entry.label}</div>`;
                }
                const isSel = String(entry.value) === strVal;
                const { main, sub } = splitOptionLabel(entry.label);
                const optSample = Boolean(lineSample && ['solid', 'dashed', 'dotted'].includes(String(entry.value)));
                return html`<button
                  type="button"
                  class="opt"
                  role="option"
                  aria-selected=${String(isSel)}
                  ?data-active=${entry.index === this.activeIndex}
                  ?disabled=${entry.disabled}
                  @pointerenter=${() => {
                    if (!entry.disabled) this.activeIndex = entry.index;
                  }}
                  @mousedown=${(e) => e.preventDefault()}
                  @click=${() => {
                    if (!entry.disabled) this.chooseOption(entry.value);
                  }}
                >
                  ${optSample ? html`<span class="sample" style=${'border-top-style:' + entry.value} aria-hidden="true"></span>` : nothing}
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
          : nothing}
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
        border: 0;
        border-radius: var(--pc-radius);
        background: var(--pc-soft);
      }
      :host([compact]) .segments {
        min-height: 26px;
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
        gap: 4px;
        border-radius: calc(var(--pc-radius) - 1px);
        padding: 2px 7px;
        color: var(--pc-muted);
        font-size: 12px;
        transition: background-color 120ms ease, color 120ms ease, box-shadow 120ms ease;
      }
      .segments label:hover input:enabled:not(:checked) + span {
        color: var(--pc-ink);
      }
      .segments input:checked + span {
        color: var(--pc-ink);
        background: var(--pc-bg);
        font-weight: 600;
        box-shadow: 0 1px 2px color-mix(in srgb, currentColor 10%, transparent),
          0 0 0 0.5px color-mix(in srgb, var(--pc-line) 70%, transparent);
      }
      .segments .seg-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        font-size: 12px;
        line-height: 1;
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
            html`<label title=${o.title ?? nothing}
              ><input
                type="radio"
                name="choice"
                value=${o.value}
                aria-label=${o.ariaLabel ?? (o.icon && !o.label ? o.title ?? o.value : nothing)}
                ?disabled=${disabled || o.disabled}
                .checked=${live(o.value === value)}
                @change=${(e) => {
                  if (e.target.checked) onChange?.(o.value);
                  this.requestUpdate();
                }}
              /><span>${o.icon ? html`<i class="seg-icon" aria-hidden="true">${o.icon}</i>` : nothing}${o.label ?? ''}</span></label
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
