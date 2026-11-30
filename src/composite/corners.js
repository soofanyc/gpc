import { css, html, nothing, svg } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, popoverSurfaceStyles, positionFloatingPopover, register } from '../shared.js';
import '../inputs/number.js';
import './typed.js';
import '../inspector/actions.js';
import '../inspector/fields.js';

const CORNER_PATHS = {
  'top-left': svg`<path d="M4 12V7.5A3.5 3.5 0 0 1 7.5 4H12" />`,
  'top-right': svg`<path d="M4 4h4.5A3.5 3.5 0 0 1 12 7.5V12" />`,
  'bottom-left': svg`<path d="M4 4v4.5A3.5 3.5 0 0 0 7.5 12H12" />`,
  'bottom-right': svg`<path d="M12 4v4.5A3.5 3.5 0 0 1 8.5 12H4" />`
};

const DEFAULT_CORNERS = [
  { key: 'top-left', label: '左上' },
  { key: 'top-right', label: '右上' },
  { key: 'bottom-left', label: '左下' },
  { key: 'bottom-right', label: '右下' }
];

function cornersSummary(corners) {
  const rawParts = corners.map((c) => String(c.value ?? '').trim() || String(c.fallback ?? '').trim());
  const nonEmpty = rawParts.filter(Boolean);
  const parsed = nonEmpty.map((s) => {
    const m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-z%]+)$/i);
    return m ? { num: m[1], unit: m[2].toLowerCase() } : null;
  });
  if (nonEmpty.length && parsed.every(Boolean)) {
    const firstUnit = parsed[0].unit;
    if (parsed.every((u) => u.unit === firstUnit)) {
      const nums = rawParts.map((s) => (s ? s.replace(/\s*[a-z%]+$/i, '') : '—'));
      const suffix = firstUnit === 'px' ? '' : firstUnit;
      const compact = nums.join('/') + suffix;
      return compact.length > 20 ? '四角独立' : compact;
    }
  }
  const parts = rawParts.map((raw) => (raw ? raw.replace(/px$/i, '') : '—'));
  const text = parts.join('/');
  return text.length > 20 ? '四角独立' : text;
}

function containsAcrossShadow(ancestor, node) {
  for (let cur = node; cur; ) {
    if (cur === ancestor) return true;
    cur = cur.parentNode ?? cur.host ?? null;
  }
  return false;
}

function findInputDeep(node) {
  if (!node) return null;
  if (node.matches?.('input')) return node;
  const direct = node.renderRoot?.querySelector('input') ?? node.querySelector?.('input');
  if (direct) return direct;
  const nested = node.renderRoot?.querySelector('gpc-text, gpc-number');
  return nested ? findInputDeep(nested) : null;
}

function cornersDiffer(corners) {
  if (!corners?.length) return false;
  const first = String(corners[0].value ?? '').trim();
  return corners.some((c) => String(c.value ?? '').trim() !== first);
}

/**
 * Compact 1-row corner radius editor with a 2x2 per-corner popover.
 * Works with managed configs (numeric or CSS typed values) or host-slotted native inputs.
 */
class CornersControl extends PanelControl {
  static properties = {
    open: { state: true }
  };

  static styles = [
    PanelControl.styles,
    popoverSurfaceStyles,
    css`
      .wrap {
        display: grid;
        gap: 6px;
        min-width: 0;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .row > gpc-reset {
        flex: none;
        margin-inline-start: -4px;
      }
      .main {
        flex: 1;
        min-width: 0;
      }
      .slot-pill {
        display: flex;
        align-items: center;
        gap: 5px;
        min-height: 30px;
        padding: 0 7px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .slot-pill:hover:not([data-disabled]) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .slot-pill:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .slot-pill.invalid {
        background: var(--pc-bg);
        border-color: var(--pc-error);
      }
      .slot-pill ::slotted(input) {
        flex: 1 1 0;
        width: 0;
        min-width: 0;
        min-height: 28px;
        padding: 2px 0;
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        outline: 0;
        font-variant-numeric: tabular-nums;
      }
      .corner-glyph {
        flex: none;
        width: 14px;
        height: 14px;
        stroke: var(--pc-muted);
        fill: none;
        stroke-width: 1.7;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .summary-btn {
        width: 100%;
        height: 30px;
        min-height: 30px;
        padding: 0 8px;
        display: flex;
        align-items: center;
        gap: 6px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        color: inherit;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        text-align: left;
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .summary-btn:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .summary-btn[aria-expanded='true'] {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .summary-btn span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .corners-trigger {
        position: relative;
        flex: none;
        display: grid;
        place-items: center;
        width: 30px;
        height: 30px;
        min-height: 30px;
        padding: 0;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        color: var(--pc-muted);
        transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
      }
      .corners-trigger:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
        color: var(--pc-ink);
      }
      .corners-trigger[aria-expanded='true'] {
        background: var(--pc-tint);
        border-color: var(--pc-accent);
        color: var(--pc-accent);
      }
      .corners-trigger svg {
        width: 15px;
        height: 15px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.7;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .corners-trigger .dot {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: var(--pc-accent);
      }
      .corners-popover {
        width: min(252px, calc(100vw - 16px));
      }
      .corners-popover.has-units {
        width: min(296px, calc(100vw - 16px));
      }
      .pop-head-actions {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .link-btn {
        min-height: 22px;
        padding: 2px 7px;
        border: 1px solid var(--pc-field-border);
        border-radius: 5px;
        background: var(--pc-soft);
        color: var(--pc-muted);
        font-size: 11px;
        line-height: 1.2;
      }
      .link-btn:hover:enabled {
        background: var(--pc-field-hover);
        color: var(--pc-ink);
      }
      .link-btn[aria-pressed='true'] {
        background: var(--pc-tint);
        border-color: color-mix(in srgb, var(--pc-accent) 45%, transparent);
        color: var(--pc-accent);
        font-weight: 500;
      }
      .corners-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .corners-presets {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
      }
      .corners-popover .corners-presets {
        margin-bottom: 8px;
      }
      .corners-presets button {
        min-height: 24px;
        padding: 2px 8px;
        border: 1px solid transparent;
        border-radius: calc(var(--pc-radius) - 1px);
        background: var(--pc-soft);
        color: var(--pc-muted);
        font-size: 11px;
        line-height: 1.2;
        transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
      }
      .corners-presets button:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
        color: var(--pc-ink);
      }
      .corners-presets button[aria-pressed='true'] {
        background: var(--pc-tint);
        border-color: color-mix(in srgb, var(--pc-accent) 45%, transparent);
        color: var(--pc-accent);
        font-weight: 500;
      }
      .corner-cell {
        display: grid;
        gap: 3px;
        min-width: 0;
      }
      .corner-head {
        display: flex;
        align-items: center;
        gap: 3px;
        font-size: 11px;
        color: var(--pc-muted);
      }
      .corner-head > gpc-reset {
        margin-inline-start: -4px;
      }
      .corner-input {
        width: 100%;
        min-width: 0;
        height: 30px;
        min-height: 30px;
        padding: 0 8px;
        font-variant-numeric: tabular-nums;
      }
      @media (pointer: coarse) {
        .corners-trigger {
          width: 40px;
          height: 40px;
          min-height: 40px;
        }
        .corners-presets button {
          min-height: 36px;
        }
      }
    `
  ];

  constructor() {
    super();
    this.open = false;
    this.onDocPointer = (e) => {
      if (!this.open) return;
      const path = e.composedPath();
      const pop = this.renderRoot.querySelector('.corners-popover');
      const trig = this.renderRoot.querySelector('.corners-trigger');
      const sum = this.renderRoot.querySelector('.summary-btn');
      if (!path.includes(pop) && !path.includes(trig) && !path.includes(sum)) {
        this.commitPopoverActiveInput();
        if (this.hasPopoverError()) return;
        this.closePopover(false);
      }
    };
    this.onDocKey = (e) => {
      if (!this.open || e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      this.cancelDraft();
      this.closePopover(true);
    };
    this.onReposition = () => {
      if (this.open) this.positionPopover();
    };
  }

  disconnectedCallback() {
    this.closePopover(false);
    super.disconnectedCallback();
  }

  configChanged(old, next) {
    const switched = old.target !== next.target;
    if (switched || next.disabled) {
      this.cancelDraft();
      this.closePopover(false);
    }
  }

  /** Discard pending numeric or text drafts across unified and per-corner inputs. */
  cancelDraft() {
    this.cancelChildDrafts('gpc-number, gpc-typed-value');
  }

  commitPopoverActiveInput() {
    const pop = this.renderRoot?.querySelector('.corners-popover');
    if (!pop) return;
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    if (!active || active === document.body) return;
    const inShadowPopover = containsAcrossShadow(pop, active);
    const inSlottedCorner = [...this.querySelectorAll(':scope > [slot]:not([slot="all"])')].some(
      (el) => el === active || el.contains(active)
    );
    if (inShadowPopover || inSlottedCorner) active.blur();
  }

  hasPopoverError() {
    const pop = this.renderRoot?.querySelector('.corners-popover');
    if (!pop) return false;
    for (const child of pop.querySelectorAll('gpc-number, gpc-typed-value')) {
      if (child.error || child.nuError) return true;
      if (child.renderRoot?.querySelector('gpc-text, gpc-number')?.error) return true;
    }
    if (this.config.corners?.some((c) => Boolean(c.error))) return true;
    for (const slotted of this.querySelectorAll(':scope > [slot]:not([slot="all"])')) {
      if (slotted.getAttribute('aria-invalid') === 'true') return true;
    }
    return false;
  }

  positionPopover() {
    const trig = this.renderRoot.querySelector('.corners-trigger') ?? this.renderRoot.querySelector('.summary-btn');
    const pop = this.renderRoot.querySelector('.corners-popover');
    positionFloatingPopover(trig, pop, { align: 'end', gap: 6 });
  }

  async openPopover() {
    if (this.open || this.config.disabled) return;
    this.open = true;
    await this.updateComplete;
    const pop = this.renderRoot.querySelector('.corners-popover');
    if (!pop || !this.isConnected) return;
    if (!pop.matches(':popover-open')) pop.showPopover();
    this.positionPopover();
    document.addEventListener('pointerdown', this.onDocPointer, true);
    document.addEventListener('keydown', this.onDocKey, true);
    window.addEventListener('resize', this.onReposition);
    window.addEventListener('scroll', this.onReposition, true);
  }

  closePopover(returnFocus = false) {
    if (!this.open) return;
    this.open = false;
    document.removeEventListener('pointerdown', this.onDocPointer, true);
    document.removeEventListener('keydown', this.onDocKey, true);
    window.removeEventListener('resize', this.onReposition);
    window.removeEventListener('scroll', this.onReposition, true);
    const pop = this.renderRoot?.querySelector('.corners-popover');
    if (pop?.matches(':popover-open')) pop.hidePopover();
    if (returnFocus) this.renderRoot?.querySelector('.corners-trigger')?.focus({ preventScroll: true });
  }

  togglePopover() {
    if (this.open) this.closePopover(false);
    else this.openPopover();
  }

  /** Focus the unified field, or open the 2x2 corners popover and focus a specific corner. */
  async focusCorner(keyOrProperty) {
    const { linked, all } = this.config;
    const isAll = keyOrProperty === 'all' || (all?.property && keyOrProperty === all.property);
    if (isAll && linked !== false) {
      await this.updateComplete;
      const slottedAll = this.querySelector(':scope > [slot="all"]');
      if (slottedAll && !slottedAll.disabled) {
        slottedAll.focus();
        return;
      }
      const mainTarget = this.renderRoot.querySelector('.main [data-corner], .main [data-property]');
      const mainInput = findInputDeep(mainTarget);
      if (mainInput && !mainInput.disabled) {
        mainInput.focus();
        return;
      }
    }
    await this.openPopover();
    await this.updateComplete;
    const slotted =
      (keyOrProperty !== 'all' ? this.querySelector(`:scope > [slot="${keyOrProperty}"]`) : null) ??
      [...this.querySelectorAll(`:scope > [data-property="${keyOrProperty}"]`)].find(
        (el) => el.getAttribute('slot') !== 'all'
      );
    if (slotted && !slotted.disabled) {
      slotted.focus();
      return;
    }
    const pop = this.renderRoot.querySelector('.corners-popover');
    const target = [...(pop?.querySelectorAll('[data-corner], [data-property]') ?? [])].find(
      (el) => el.dataset.corner === keyOrProperty || el.dataset.property === keyOrProperty
    );
    const input = findInputDeep(target);
    if (input && !input.disabled) input.focus();
  }

  renderFieldControl(field, slotName, cornerKey) {
    const hasSlot = Boolean(this.querySelector(`:scope > [slot="${slotName}"]`));
    const disabled = Boolean(this.config.disabled || field?.disabled);
    const glyph = CORNER_PATHS[cornerKey] ?? CORNER_PATHS['top-left'];
    if (hasSlot) {
      return html`<div class=${'slot-pill' + (field?.error ? ' invalid' : '')} ?data-disabled=${disabled}>
        ${slotName === 'all' ? html`<svg class="corner-glyph" viewBox="0 0 16 16" aria-hidden="true">${glyph}</svg>` : nothing}
        <slot name=${slotName} @slotchange=${() => this.requestUpdate()}></slot>
      </div>`;
    }
    if (!field) return nothing;
    const effectiveFormat = field.format ?? this.config.format;
    const isNumberUnit = effectiveFormat === 'number-unit' || Boolean(field.units?.length);
    const nativeInput =
      !isNumberUnit && effectiveFormat !== 'number' && Boolean(field.onStart || field.onFinish || field.property);
    const useNumber =
      !isNumberUnit &&
      !nativeInput &&
      (effectiveFormat === 'number' || (effectiveFormat === undefined && typeof field.value === 'number'));
    if (useNumber) {
      const { onReset: _r, ...rest } = field;
      return html`<gpc-number
        compact
        data-corner=${cornerKey ?? 'all'}
        data-property=${field.property ?? nothing}
        .config=${{
          label: field.label || this.config.label || '圆角',
          unit: field.unit ?? this.config.unit ?? 'px',
          min: 0,
          stepButtons: field.stepButtons ?? false,
          disabled,
          ...rest
        }}
      ></gpc-number>`;
    }
    const { onReset: _r, ...rest } = field;
    if (nativeInput) {
      return html`<gpc-typed-value compact data-corner=${cornerKey ?? 'all'} .config=${{ ...rest, disabled }}>
        <input
          class="corner-input"
          type="text"
          aria-label=${field.label || this.config.label || '圆角'}
          data-corner=${cornerKey ?? 'all'}
          data-property=${field.property ?? nothing}
          aria-describedby=${field.error ? 'error-' + (cornerKey ?? 'all') : nothing}
          spellcheck="false"
        />
      </gpc-typed-value>`;
    }
    return html`<gpc-typed-value
      compact
      data-corner=${cornerKey ?? 'all'}
      data-property=${field.property ?? nothing}
      .config=${{
        label: field.label || this.config.label || '圆角',
        unit: isNumberUnit ? undefined : field.unit ?? this.config.unit,
        min: isNumberUnit ? field.min ?? 0 : field.min,
        maxUnitButtons: cornerKey === 'all' ? field.maxUnitButtons : field.maxUnitButtons ?? 2,
        disabled,
        ...rest
      }}
    ></gpc-typed-value>`;
  }

  renderPresets(presets, disabled) {
    if (!presets?.length) return nothing;
    return html`<div class="corners-presets" role="group" aria-label="圆角预设">
      ${presets.map(
        (preset) => html`<button
          type="button"
          aria-pressed=${String(Boolean(preset.active))}
          ?disabled=${Boolean(disabled || preset.disabled)}
          @click=${() => preset.onSelect?.()}
        >
          ${preset.label}
        </button>`
      )}
    </div>`;
  }

  render() {
    const {
      target,
      label = '圆角',
      disabled,
      linked,
      onToggleLinked,
      all,
      corners,
      presets,
      presetsPlacement = 'popover'
    } = this.config;
    const cornerList = corners?.length ? corners : DEFAULT_CORNERS.map((d) => ({ ...d, disabled: true }));
    const hasCorners = Boolean(corners?.length || cornerList.some((c) => this.querySelector(`:scope > [slot="${c.key}"]`)));
    const isUnlinked = linked === false;
    const isActiveIndicator =
      isUnlinked || cornersDiffer(corners) || (!all?.onReset && Boolean(corners?.some((c) => Boolean(c.onReset))));
    const hasCornerUnits = cornerList.some(
      (c) => (c.format ?? this.config.format) === 'number-unit' || Boolean(c.units?.length)
    );

    return keyed(
      target,
      html`<div class="wrap" role="group" aria-label=${label}>
        <div class="row">
          ${all?.onReset
            ? html`<gpc-reset
                .config=${{
                  label: all.label || label,
                  ariaLabel: all.resetAriaLabel,
                  disabled: Boolean(disabled || all.disabled),
                  onReset: all.onReset
                }}
              ></gpc-reset>`
            : nothing}
          <div class="main">
            ${isUnlinked && hasCorners
              ? html`<button
                  type="button"
                  class="summary-btn"
                  aria-haspopup="dialog"
                  aria-expanded=${String(this.open)}
                  aria-label=${label + '，点击展开四角设置'}
                  ?disabled=${disabled}
                  @click=${() => this.togglePopover()}
                >
                  <svg class="corner-glyph" viewBox="0 0 16 16" aria-hidden="true">${CORNER_PATHS['top-left']}</svg>
                  <span>${cornersSummary(cornerList)}</span>
                </button>`
              : this.renderFieldControl(all, 'all', 'all')}
          </div>
          ${hasCorners
            ? html`<button
                type="button"
                class="corners-trigger"
                aria-haspopup="dialog"
                aria-expanded=${String(this.open)}
                aria-label="编辑四角圆角"
                title="编辑四角圆角"
                ?disabled=${disabled}
                @click=${() => this.togglePopover()}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 6.5V5a2 2 0 0 1 2-2h1.5M9.5 3H11a2 2 0 0 1 2 2v1.5M13 9.5V11a2 2 0 0 1-2 2H9.5M6.5 13H5a2 2 0 0 1-2-2V9.5" />
                </svg>
                ${isActiveIndicator ? html`<i class="dot" aria-hidden="true"></i>` : nothing}
              </button>`
            : nothing}
          <slot name="tools"></slot>
        </div>
        ${presetsPlacement === 'inline' ? this.renderPresets(presets, disabled) : nothing}
        ${all?.error && !isUnlinked
          ? html`<gpc-feedback id="error-all" .config=${{ kind: 'error', text: all.error }}></gpc-feedback>`
          : nothing}
        ${hasCorners
          ? html`<div
              class=${'gpc-popover corners-popover' + (hasCornerUnits ? ' has-units' : '')}
              popover="manual"
              role="dialog"
              aria-label="四角圆角"
            >
              <div class="gpc-popover-head">
                <h4 class="gpc-popover-title">四角圆角</h4>
                <span class="pop-head-actions">
                  ${onToggleLinked
                    ? html`<button
                        type="button"
                        class="link-btn"
                        aria-pressed=${String(linked !== false)}
                        ?disabled=${disabled}
                        @click=${() => {
                          const nextLinked = linked === false;
                          if (nextLinked) this.cancelDraft();
                          onToggleLinked(nextLinked);
                          if (nextLinked) this.closePopover(true);
                        }}
                      >
                        ${linked === false ? '四角独立' : '四角联动'}
                      </button>`
                    : nothing}
                  <button
                    type="button"
                    class="gpc-popover-close"
                    aria-label="关闭四角圆角"
                    @click=${() => this.closePopover(true)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>
                  </button>
                </span>
              </div>
              ${presetsPlacement !== 'inline' ? this.renderPresets(presets, disabled) : nothing}
              <div class="corners-grid">
                ${cornerList.map(
                  (corner) => html`<div class="corner-cell">
                    <div class="corner-head">
                      ${corner.onReset
                        ? html`<gpc-reset
                            .config=${{
                              label: corner.label,
                              ariaLabel: corner.resetAriaLabel,
                              disabled: Boolean(disabled || corner.disabled),
                              onReset: corner.onReset
                            }}
                          ></gpc-reset>`
                        : nothing}
                      <svg class="corner-glyph" viewBox="0 0 16 16" aria-hidden="true">
                        ${CORNER_PATHS[corner.key] ?? CORNER_PATHS['top-left']}
                      </svg>
                      <span>${corner.label}</span>
                      <slot name=${corner.key + '-tools'}></slot>
                    </div>
                    ${this.renderFieldControl(corner, corner.key, corner.key)}
                    ${corner.error
                      ? html`<gpc-feedback
                          id=${'error-' + corner.key}
                          .config=${{ kind: 'error', text: corner.error }}
                        ></gpc-feedback>`
                      : nothing}
                  </div>`
                )}
              </div>
            </div>`
          : nothing}
      </div>`
    );
  }
}

register('gpc-corners', CornersControl);
