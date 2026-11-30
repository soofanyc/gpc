import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PanelControl, register } from '../shared.js';
import { shouldShowUnit } from '../inputs/field.js';
import '../inputs/text.js';
import '../inputs/number.js';
import '../inputs/choice.js';
import '../inspector/actions.js';
import '../inspector/fields.js';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeUnits(rawUnits) {
  const list = Array.isArray(rawUnits) && rawUnits.length ? rawUnits : ['px', '%'];
  return list.map((item) => {
    if (typeof item === 'string') return { value: item, label: item, suffix: item, asNumber: false };
    const value = String(item.value ?? item.suffix ?? item.label ?? '');
    return {
      ...item,
      value,
      label: item.label ?? value,
      suffix: item.suffix ?? value,
      asNumber: Boolean(item.asNumber)
    };
  });
}

function parseNumberUnitValue(value, units, fallbackUnit) {
  const defaultUnit = fallbackUnit && units.some((u) => u.value === fallbackUnit) ? fallbackUnit : units[0].value;
  if (value == null || value === '') return { num: undefined, unit: defaultUnit };
  if (typeof value === 'number' && Number.isFinite(value)) {
    const numUnit = units.find((u) => u.asNumber)?.value ?? defaultUnit;
    return { num: value, unit: numUnit };
  }
  const text = String(value).trim();
  if (!text) return { num: undefined, unit: defaultUnit };
  const byLen = [...units].filter((u) => u.suffix).sort((a, b) => b.suffix.length - a.suffix.length);
  for (const u of byLen) {
    const match = text.match(new RegExp(`^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))\\s*${escapeRegex(u.suffix)}$`, 'i'));
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) return { num: n, unit: u.value };
    }
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text)) {
    const numUnit = units.find((u) => u.asNumber)?.value ?? defaultUnit;
    return { num: Number(text), unit: numUnit };
  }
  return { num: undefined, raw: text, unit: defaultUnit };
}

function parseNumberUnitDraft(raw, activeUnit, units) {
  const text = String(raw ?? '').trim();
  if (!text) return { empty: true, unit: activeUnit };
  const byLen = [...units].filter((u) => u.suffix).sort((a, b) => b.suffix.length - a.suffix.length);
  for (const u of byLen) {
    const match = text.match(new RegExp(`^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))\\s*${escapeRegex(u.suffix)}$`, 'i'));
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) return { empty: false, num: n, unit: u.value };
    }
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text)) {
    const n = Number(text);
    if (Number.isFinite(n)) return { empty: false, num: n, unit: activeUnit };
  }
  return { invalid: true, message: '请输入有效数字。' };
}

/** Edit a typed value, a numeric value with switchable units, or host a native CSS input. */
class TypedValue extends PanelControl {
  static properties = {
    nuDraft: { state: true },
    nuUnit: { state: true },
    nuError: { state: true }
  };

  static styles = [
    PanelControl.styles,
    css`
      .field {
        display: grid;
        min-width: 0;
        gap: 4px;
      }
      .caption {
        display: flex;
        align-items: center;
        gap: 3px;
        min-width: 0;
      }
      .caption gpc-field-label {
        flex: 0 1 auto;
        min-width: 0;
        color: var(--pc-muted);
        font-size: 0.9em;
      }
      .caption small,
      .hint {
        font-size: 0.86em;
        color: var(--pc-muted);
      }
      .caption small {
        margin-inline-start: auto;
      }
      .caption > gpc-reset {
        margin-inline-start: -4px;
      }
      :host([compact]) .caption {
        display: none;
      }
      .slot-box,
      .nu-box {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        min-height: 30px;
        padding: 0 8px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .nu-box {
        padding: 0 3px 0 8px;
      }
      .slot-box:hover:not([data-disabled]),
      .nu-box:hover:not([data-disabled]) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .slot-box:focus-within,
      .nu-box:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .slot-box.invalid,
      .nu-box.invalid {
        background: var(--pc-bg);
        border-color: var(--pc-error);
      }
      .slot-box ::slotted(input),
      .nu-input {
        flex: 1 1 0;
        width: 0;
        min-width: 0;
        min-height: 28px;
        padding: 3px 0;
        border: 0;
        background: transparent;
        box-shadow: none;
        outline: 0;
        color: inherit;
        font: inherit;
        font-variant-numeric: tabular-nums;
      }
      .nu-input:hover:enabled,
      .nu-input:focus {
        background: transparent;
        border: 0;
        box-shadow: none;
      }
      .slot-prefix,
      .slot-unit,
      .nu-prefix {
        flex: none;
        font-size: 11px;
        color: var(--pc-muted);
        user-select: none;
      }
      .slot-prefix,
      .nu-prefix {
        font-weight: 500;
      }
      .nu-units {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 1px;
        padding: 2px;
        border-radius: calc(var(--pc-radius) - 2px);
        background: var(--pc-soft);
      }
      .nu-unit-btn {
        min-width: 24px;
        height: 20px;
        min-height: 20px;
        padding: 0 5px;
        border: 0;
        border-radius: calc(var(--pc-radius) - 3px);
        background: transparent;
        color: var(--pc-muted);
        font-size: 11px;
        font-weight: 500;
        line-height: 1;
        transition: background-color 120ms ease, color 120ms ease, box-shadow 120ms ease;
      }
      .nu-unit-btn:hover:enabled {
        color: var(--pc-ink);
        background: color-mix(in srgb, var(--pc-ink) 6%, transparent);
      }
      .nu-unit-btn[aria-pressed='true'] {
        background: var(--pc-bg);
        color: var(--pc-ink);
        font-weight: 600;
        box-shadow: 0 1px 2px color-mix(in srgb, var(--pc-ink) 12%, transparent);
      }
      .nu-unit-btn:focus-visible {
        outline-offset: -1px;
      }
      .nu-unit-select {
        flex: none;
        height: 24px;
        min-height: 24px;
        padding: 0 4px;
        border: 0;
        border-radius: calc(var(--pc-radius) - 2px);
        background: var(--pc-soft);
        color: var(--pc-muted);
        font-size: 11px;
        font-weight: 500;
      }
      .nu-unit-select:hover:enabled {
        color: var(--pc-ink);
      }
      .picks {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 6px;
      }
      .picks span,
      .type {
        color: var(--pc-muted);
        font-size: 0.86em;
      }
      .picks button {
        padding: 3px 7px;
        border-color: transparent;
        background: var(--pc-soft);
        font-size: 12px;
      }
      .picks button:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .type {
        margin: 5px 0 0;
      }
      gpc-number {
        margin-top: 6px;
      }
      @media (pointer: coarse) {
        .nu-box {
          min-height: 44px;
        }
        .nu-unit-btn {
          min-width: 32px;
          height: 32px;
          min-height: 32px;
        }
        .picks button {
          min-height: 44px;
        }
      }
    `
  ];
  lastNumber = undefined;

  constructor() {
    super();
    this.nuDraft = null;
    this.nuUnit = '';
    this.nuError = '';
  }

  isNumberUnitMode(cfg = this.config) {
    if (this.querySelector('input')) return false;
    return cfg.format === 'number-unit' || (Array.isArray(cfg.units) && cfg.units.length > 0);
  }

  resolvedUnits(cfg = this.config) {
    return normalizeUnits(cfg.units);
  }

  activeUnitKey(cfg = this.config) {
    const units = this.resolvedUnits(cfg);
    const parsed = parseNumberUnitValue(cfg.value, units, this.nuUnit || cfg.defaultUnit);
    if (this.nuDraft !== null && this.nuUnit && units.some((u) => u.value === this.nuUnit)) return this.nuUnit;
    if (cfg.value != null && cfg.value !== '') return parsed.unit;
    if (this.nuUnit && units.some((u) => u.value === this.nuUnit)) return this.nuUnit;
    return parsed.unit;
  }

  unitMeta(unitKey, cfg = this.config) {
    const units = this.resolvedUnits(cfg);
    const u = units.find((item) => item.value === unitKey) ?? units[0];
    return {
      ...u,
      min: u.min ?? cfg.min,
      max: u.max ?? cfg.max,
      step: u.step ?? cfg.step,
      placeholder: u.placeholder ?? cfg.placeholder
    };
  }

  formatNumberUnit(num, unitKey, cfg = this.config) {
    if (num === undefined) return undefined;
    const u = this.unitMeta(unitKey, cfg);
    if (cfg.formatValue) return cfg.formatValue(num, u.value);
    if (u.asNumber) return num;
    return `${num}${u.suffix ?? u.value}`;
  }

  validateNumberUnit(num, unitKey, cfg = this.config) {
    if (num === undefined) {
      return cfg.validate?.(undefined) || '';
    }
    if (!Number.isFinite(num)) return '请输入有效数字。';
    const u = this.unitMeta(unitKey, cfg);
    if (u.min != null && num < u.min) return `不能小于 ${u.min}${u.label}。`;
    if (u.max != null && num > u.max) return `不能大于 ${u.max}${u.label}。`;
    const formatted = this.formatNumberUnit(num, unitKey, cfg);
    return cfg.validate?.(formatted) || '';
  }

  setNuError(message, owner = this.config) {
    if (this.nuError === message) return;
    this.nuError = message;
    owner.onFeedback?.(message);
  }

  configChanged(previous, next) {
    const switched = previous.scope !== next.scope || previous.format !== next.format;
    if (switched) {
      this.lastNumber = undefined;
      this.nuUnit = '';
    }
    if (typeof next.value === 'number') this.lastNumber = next.value;
    if (switched || next.disabled) {
      this.cancelDraft(previous);
    } else if (previous.value !== next.value) {
      this.nuDraft = null;
      this.setNuError('', previous);
    }
    if (this.isNumberUnitMode(next)) {
      const units = this.resolvedUnits(next);
      const parsed = parseNumberUnitValue(next.value, units, this.nuUnit || next.defaultUnit);
      if (next.value != null && next.value !== '') this.nuUnit = parsed.unit;
      else if (!this.nuUnit || !units.some((u) => u.value === this.nuUnit)) this.nuUnit = parsed.unit;
    }
  }

  /** End the old host's CSS edit or discard its nested text or numeric draft. */
  cancelDraft(owner = this.config) {
    this.composing = false;
    this.finishInput(false, owner);
    const hadNuDraft = this.nuDraft !== null;
    this.nuDraft = null;
    this.setNuError('', owner);
    if (hadNuDraft) owner.onPreview?.(owner.value);
    this.cancelChildDrafts('gpc-text, gpc-number');
  }

  applyNumberUnit(num, unitKey, reset = false) {
    const c = this.config;
    const msg = this.validateNumberUnit(num, unitKey, c);
    if (msg) {
      this.setNuError(msg);
      return false;
    }
    this.nuUnit = unitKey;
    this.nuDraft = null;
    this.setNuError('');
    if (reset && c.onReset) {
      c.onReset();
    } else {
      const formatted = this.formatNumberUnit(num, unitKey, c);
      if (formatted !== c.value) c.onChange?.(formatted);
    }
    return true;
  }

  commitNumberUnit() {
    if (!this.isConnected || this.config.disabled || this.nuDraft === null) return true;
    const units = this.resolvedUnits();
    const activeUnit = this.activeUnitKey();
    const res = parseNumberUnitDraft(this.nuDraft, activeUnit, units);
    if (res.invalid) {
      this.setNuError(res.message);
      return false;
    }
    if (res.empty) return this.applyNumberUnit(undefined, res.unit, true);
    return this.applyNumberUnit(res.num, res.unit, false);
  }

  stepNumberUnit(direction, multiplier = 1) {
    if (this.config.disabled) return;
    const units = this.resolvedUnits();
    const activeUnit = this.activeUnitKey();
    const meta = this.unitMeta(activeUnit);
    let currentNum;
    let targetUnit = activeUnit;
    if (this.nuDraft !== null) {
      const res = parseNumberUnitDraft(this.nuDraft, activeUnit, units);
      if (res.invalid) {
        this.setNuError(res.message);
        return;
      }
      if (!res.empty) {
        currentNum = res.num;
        targetUnit = res.unit;
      }
    } else {
      const parsed = parseNumberUnitValue(this.config.value, units, activeUnit);
      currentNum = parsed.num;
    }
    const base = currentNum ?? Math.max(meta.min ?? 0, 0);
    const step = Number.isFinite(meta.step) && meta.step > 0 ? meta.step : 1;
    const rawNext = Number((base + direction * step * multiplier).toPrecision(15));
    const clamped = Math.min(meta.max ?? Infinity, Math.max(meta.min ?? -Infinity, rawNext));
    this.applyNumberUnit(clamped, targetUnit, false);
  }

  switchUnit(nextUnit) {
    if (this.config.disabled) return;
    const units = this.resolvedUnits();
    const oldUnit = this.activeUnitKey();
    if (oldUnit === nextUnit) return;
    let currentNum;
    if (this.nuDraft !== null) {
      const res = parseNumberUnitDraft(this.nuDraft, oldUnit, units);
      if (res.invalid) {
        this.nuUnit = nextUnit;
        this.setNuError(res.message);
        return;
      }
      if (!res.empty) currentNum = res.num;
    } else {
      const parsed = parseNumberUnitValue(this.config.value, units, oldUnit);
      currentNum = parsed.num;
    }
    if (currentNum === undefined) {
      this.nuUnit = nextUnit;
      this.nuDraft = null;
      this.setNuError('');
      this.renderRoot.querySelector('.nu-input')?.focus();
      return;
    }
    const targetMeta = this.unitMeta(nextUnit);
    let converted = this.config.convertUnit
      ? this.config.convertUnit(currentNum, oldUnit, nextUnit)
      : currentNum;
    if (!Number.isFinite(converted)) converted = currentNum;
    converted = Math.min(targetMeta.max ?? Infinity, Math.max(targetMeta.min ?? -Infinity, converted));
    converted = Number(converted.toPrecision(15));
    this.applyNumberUnit(converted, nextUnit, false);
  }

  applyNumberUnitPreset(preset) {
    if (this.config.disabled) return;
    const raw = typeof preset === 'object' && preset !== null ? preset.value : preset;
    if (raw === undefined || raw === '') {
      this.applyNumberUnit(undefined, this.activeUnitKey(), true);
      return;
    }
    const units = this.resolvedUnits();
    const parsed = parseNumberUnitValue(raw, units, this.activeUnitKey());
    if (parsed.num !== undefined) this.applyNumberUnit(parsed.num, parsed.unit, false);
  }

  parsed(raw) {
    const text = raw.trim();
    if (!text) return undefined;
    return this.config.parse ? this.config.parse(text) : text;
  }
  message(raw) {
    try {
      return this.config.validate?.(this.parsed(raw)) || '';
    } catch (error) {
      return error.message || '请输入有效的值。';
    }
  }
  updated() {
    const input = this.querySelector('input');
    if (!input) return;
    const {value = '', placeholder = '', disabled, invalid} = this.config;
    if (!this.composing && input.value !== value) input.value = value;
    input.placeholder = placeholder;
    input.disabled = Boolean(disabled);
    input.setAttribute('aria-invalid', String(Boolean(invalid)));
  }
  startInput() {
    if (this.editing || this.config.disabled) return;
    this.editing = true;
    this.config.onStart?.();
  }
  finishInput(commit, owner = this.config) {
    if (!this.editing) return;
    this.editing = false;
    owner.onFinish?.(commit);
  }
  previewInput(event) {
    if (event.isComposing || this.composing || this.config.disabled) return;
    this.startInput();
    this.config.onPreview?.(event.target.value);
  }
  inputKey(event) {
    if (event.isComposing || this.composing || event.keyCode === 229) {
      event.stopPropagation();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.finishInput(false);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!(this.config.invalid && this.config.keepFocusOnError)) event.target.blur();
    }
  }
  nativeSlot() {
    return html`<slot
      @slotchange=${() => this.requestUpdate()}
      @focusin=${this.startInput}
      @focusout=${() => this.finishInput(true)}
      @compositionstart=${() => { this.composing = true; }}
      @compositionend=${event => { this.composing = false; this.previewInput(event); }}
      @input=${this.previewInput}
      @keydown=${this.inputKey}
    ></slot>`;
  }
  fillPreset(value) {
    const input = this.querySelector('input');
    if (!input) return this.renderRoot.querySelector('gpc-text').setDraft(value);
    input.focus();
    input.value = String(value);
    input.dispatchEvent(new Event('input', {bubbles:true}));
  }

  renderNumberUnit() {
    const c = this.config;
    const units = this.resolvedUnits(c);
    const activeUnit = this.activeUnitKey(c);
    const meta = this.unitMeta(activeUnit, c);
    const parsed = parseNumberUnitValue(c.value, units, activeUnit);
    const displayed =
      this.nuDraft !== null
        ? this.nuDraft
        : parsed.num !== undefined
          ? String(parsed.num)
          : parsed.raw ?? '';
    const label = c.label ?? '';
    const captionLabel = c.caption ?? label;
    const placeholder = meta.placeholder ?? '自动';
    const disabled = Boolean(c.disabled);
    const showDraft = Boolean(c.showDraft && this.nuDraft !== null);
    const resetHandler = c.onReset && (() => this.applyNumberUnit(undefined, activeUnit, true));
    const hasCaption = Boolean(resetHandler || captionLabel || c.info || showDraft);
    const maxUnitButtons = c.maxUnitButtons ?? 3;
    const type =
      c.value == null ? '' : { number: '数值', string: '字符串', boolean: '布尔值' }[typeof c.value];

    return html`<div class="field">
      ${hasCaption
        ? html`<div class="caption">
            ${resetHandler
              ? html`<gpc-reset
                  .config=${{ label, ariaLabel: c.resetAriaLabel, disabled, onReset: resetHandler }}
                ></gpc-reset>`
              : nothing}
            ${captionLabel
              ? html`<gpc-field-label .config=${{ label: captionLabel, htmlFor: 'nu-input' }}></gpc-field-label>`
              : nothing}
            ${c.info ? html`<gpc-info-hint .config=${c.info}></gpc-info-hint>` : nothing}
            ${showDraft ? html`<small>草稿</small>` : nothing}
          </div>`
        : nothing}
      <div class=${'nu-box' + (this.nuError ? ' invalid' : '')} ?data-disabled=${disabled}>
        ${c.prefix ? html`<span class="nu-prefix" aria-hidden="true">${c.prefix}</span>` : nothing}
        <input
          id="nu-input"
          class="nu-input"
          type="text"
          inputmode="decimal"
          role="spinbutton"
          aria-label=${label}
          aria-valuenow=${parsed.num ?? nothing}
          aria-valuemin=${meta.min ?? nothing}
          aria-valuemax=${meta.max ?? nothing}
          aria-valuetext=${parsed.num !== undefined ? `${parsed.num}${meta.label}` : placeholder}
          aria-invalid=${Boolean(this.nuError)}
          aria-describedby=${[c.hint && 'nu-hint', this.nuError && !c.onFeedback && 'nu-error']
            .filter(Boolean)
            .join(' ') || nothing}
          aria-description=${this.nuError && c.onFeedback ? this.nuError : nothing}
          placeholder=${placeholder}
          ?disabled=${disabled}
          spellcheck="false"
          autocomplete="off"
          .value=${live(displayed)}
          @input=${(e) => {
            this.nuDraft = e.target.value;
            this.setNuError('');
            if (c.onPreview) {
              const res = parseNumberUnitDraft(this.nuDraft, activeUnit, units);
              if (res.empty) {
                const ok = !this.validateNumberUnit(undefined, res.unit, c);
                c.onPreview(ok ? undefined : c.value);
              } else if (!res.invalid) {
                const ok = !this.validateNumberUnit(res.num, res.unit, c);
                c.onPreview(ok ? this.formatNumberUnit(res.num, res.unit, c) : c.value);
              }
            }
          }}
          @blur=${(e) => {
            if (e.relatedTarget?.classList?.contains('nu-unit-select')) return;
            this.commitNumberUnit();
          }}
          @keydown=${(e) => {
            if (e.isComposing || e.keyCode === 229) return;
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              this.stepNumberUnit(1, e.shiftKey ? 10 : 1);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              this.stepNumberUnit(-1, e.shiftKey ? 10 : 1);
            } else if (e.key === 'Escape' && (this.nuDraft !== null || this.nuError)) {
              e.preventDefault();
              e.stopPropagation();
              const hadError = Boolean(this.nuError);
              this.cancelDraft();
              if (!hadError) c.onFeedback?.('');
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (this.commitNumberUnit()) e.target.blur();
            }
          }}
        />
        ${units.length <= maxUnitButtons
          ? html`<div class="nu-units" role="group" aria-label=${(label ? label + ' ' : '') + '单位'}>
              ${units.map(
                (u) => html`<button
                  type="button"
                  class="nu-unit-btn"
                  aria-label=${(label ? label + '单位 ' : '单位 ') + u.label}
                  aria-pressed=${String(u.value === activeUnit)}
                  ?disabled=${disabled}
                  @mousedown=${(e) => e.preventDefault()}
                  @click=${() => this.switchUnit(u.value)}
                >
                  ${u.label}
                </button>`
              )}
            </div>`
          : html`<select
              class="nu-unit-select"
              aria-label=${(label ? label + ' ' : '') + '单位'}
              ?disabled=${disabled}
              .value=${activeUnit}
              @change=${(e) => this.switchUnit(e.target.value)}
              @blur=${(e) => {
                if (e.relatedTarget?.classList?.contains('nu-input')) return;
                if (this.nuDraft !== null) this.commitNumberUnit();
              }}
            >
              ${units.map((u) => html`<option value=${u.value} ?selected=${u.value === activeUnit}>${u.label}</option>`)}
            </select>`}
      </div>
      ${c.presets?.length
        ? html`<div class="picks">
            <span>填入</span>${c.presets.map((p) => {
              const itemLabel = typeof p === 'object' && p !== null ? p.label : String(p);
              return html`<button
                type="button"
                aria-label=${'填入 ' + itemLabel}
                ?disabled=${disabled}
                @mousedown=${(e) => e.preventDefault()}
                @click=${() => this.applyNumberUnitPreset(p)}
              >
                ${itemLabel}
              </button>`;
            })}
          </div>`
        : nothing}
      ${c.hint ? html`<span class="hint" id="nu-hint">${c.hint}</span>` : nothing}
      ${this.nuError && !c.onFeedback
        ? html`<gpc-feedback id="nu-error" .config=${{ kind: 'error', text: this.nuError }}></gpc-feedback>`
        : nothing}
      ${c.showType && type ? html`<p class="type">生效类型 · ${type}</p>` : nothing}
    </div>`;
  }

  render() {
    const c = this.config;
    if (c.format === 'boolean-number') {
      const mode =
        typeof c.value === 'number' ? 'number' : c.value === true ? 'true' : c.value === false ? 'false' : '';
      const number = c.number ?? {};
      return html`<gpc-segments
          .config=${{
            label: c.label,
            disabled: c.disabled,
            value: mode,
            onReset: c.onReset,
            options: { false: '关闭', true: '开启', number: '指定系数' },
            onChange: (next) =>
              c.onChange?.(
                next === 'number' ? (this.lastNumber ?? number.defaultValue ?? 0) : next === 'true'
              )
          }}
        ></gpc-segments>
        ${mode === 'number'
          ? html`<gpc-number
              .config=${{
                ...number,
                scope: c.scope,
                showDraft: true,
                label: number.label ?? '系数',
                value: c.value,
                disabled: c.disabled,
                validate: c.validate,
                onChange: (v) => (v === undefined && c.onReset ? c.onReset() : c.onChange?.(v))
              }}
            ></gpc-number>`
          : nothing}`;
    }
    if (this.isNumberUnitMode(c)) {
      return this.renderNumberUnit();
    }
    const text = {
      scope: c.scope,
      label: c.label,
      caption: c.caption,
      prefix: c.prefix,
      unit: c.unit,
      value: c.value == null ? '' : String(c.value),
      placeholder: c.placeholder,
      disabled: c.disabled,
      onReset: c.onReset,
      resetAriaLabel: c.resetAriaLabel,
      info: c.info,
      showDraft: true,
      draftHint: '回车或移出输入框应用，Esc 放弃。',
      onFeedback: c.onFeedback,
      validate: (raw) => this.message(raw),
      validateReset: () => c.validate?.(undefined),
      onChange: (raw) => {
        const v = this.parsed(raw);
        if (v === undefined && c.onReset) c.onReset();
        else if (v !== c.value) c.onChange?.(v);
      }
    };
    const type =
      c.value == null ? '' : { number: '数值', string: '字符串', boolean: '布尔值' }[typeof c.value];
    const input = this.querySelector('input');
    const wrapSlot = Boolean(input && (c.prefix || c.unit));
    const showSlotUnit = wrapSlot && shouldShowUnit(input.value || c.value, c.unit);
    return html`${wrapSlot
        ? html`<div class=${'slot-box' + (c.invalid ? ' invalid' : '')} ?data-disabled=${Boolean(c.disabled)}>
            ${c.prefix ? html`<span class="slot-prefix" aria-hidden="true">${c.prefix}</span>` : nothing}
            ${this.nativeSlot()}
            ${showSlotUnit ? html`<span class="slot-unit">${c.unit}</span>` : nothing}
          </div>`
        : this.nativeSlot()}${input ? nothing : html`<gpc-text .config=${text}></gpc-text>`} ${c.presets?.length
        ? html`<div class="picks">
            <span>填入</span>${c.presets.map(
              (p) =>
                html`<button
                  type="button"
                  aria-label=${'填入 ' + p}
                  ?disabled=${c.disabled}
                  @mousedown=${(e) => e.preventDefault()}
                  @click=${() => this.fillPreset(p)}
                >
                  ${p}
                </button>`
            )}
          </div>`
        : nothing}
      ${c.showType && type ? html`<p class="type">生效类型 · ${type}</p>` : nothing}`;
  }
}
register('gpc-typed-value', TypedValue);
