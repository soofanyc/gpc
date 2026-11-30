import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, popoverSurfaceStyles, positionFloatingPopover, register } from '../shared.js';
import { readColor, withAlpha } from '../color/shared/value.js';
import './typed.js';
import '../color/basic/color-input.js';
import '../color/basic/basic.js';

export const strokeLineTypes = [
  { value: 'solid', label: '实线' },
  { value: 'dashed', label: '虚线' },
  { value: 'dotted', label: '点线' }
];

function edgesSummary(edges) {
  const parts = edges.map((e) => {
    const raw = String(e.value ?? '').trim();
    if (!raw) return '—';
    return raw.replace(/px$/i, '');
  });
  const text = parts.join('/');
  return text.length > 14 ? '四边独立' : text;
}

/** Compact 2-row stroke editor (color+opacity; width+line+per-side popover). Keeps host preview/commit callbacks. */
class Stroke extends PanelControl {
  static properties = {
    alphaOpen: { state: true },
    edgesOpen: { state: true }
  };
  static styles = [
    PanelControl.styles,
    popoverSurfaceStyles,
    css`
      .group {
        display: grid;
        gap: 6px;
      }
      .row-main {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .row-color {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .cell {
        display: flex;
        align-items: center;
        gap: 3px;
        min-width: 0;
      }
      .cell > gpc-reset,
      .row-color > gpc-reset {
        flex: none;
        margin-inline-start: -4px;
      }
      .cell > gpc-number,
      .cell > gpc-select,
      .cell > gpc-typed-value,
      .cell > .edges-trigger {
        flex: 1;
        min-width: 0;
      }
      .color-shell {
        display: flex;
        align-items: center;
        flex: 1;
        min-width: 0;
      }
      .color-shell > gpc-color:not([data-swatch]) {
        flex: 1;
        min-width: 0;
      }
      .color-shell.slotted {
        min-height: 30px;
        gap: 4px;
        padding: 0 6px 0 3px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .color-shell.slotted:hover:not(:has(:disabled)) {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .color-shell.slotted:focus-within {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .color-shell.slotted > gpc-color {
        --gpc-field-bg: transparent;
        --gpc-field-hover: transparent;
        --gpc-field-border: transparent;
        --gpc-field-hover-border: transparent;
        flex: none;
      }
      ::slotted([slot='color-value']) {
        flex: 1 1 0;
        min-width: 0;
        width: 0;
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        outline: 0;
        padding: 2px 2px !important;
        font-variant-numeric: tabular-nums;
      }
      .tools {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex: none;
      }
      .extra,
      .opacity {
        min-width: 0;
      }
      .alpha {
        flex: none;
        min-width: 46px;
        height: 30px;
        min-height: 30px;
        padding: 0 7px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        font: 12px/1 ui-monospace, SFMono-Regular, Consolas, monospace;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: inherit;
        transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
      }
      .alpha:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .alpha[aria-expanded='true'] {
        border-color: var(--pc-accent);
        background: var(--pc-tint);
        color: var(--pc-accent);
      }
      .edges-trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        height: 30px;
        min-height: 30px;
        padding: 0 8px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        color: inherit;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        text-align: left;
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .edges-trigger:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .edges-trigger[aria-expanded='true'] {
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .edges-trigger .summary {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .edges-trigger svg {
        width: 14px;
        height: 14px;
        flex: none;
        stroke: var(--pc-muted);
        fill: none;
        stroke-width: 1.7;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .edges-trigger[aria-expanded='true'] svg {
        stroke: var(--pc-accent);
      }
      .edges-popover {
        width: min(244px, calc(100vw - 16px));
      }
      .edges-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .edge-item {
        display: grid;
        gap: 3px;
        min-width: 0;
      }
      .edge-item small {
        font-size: 11px;
        color: var(--pc-muted);
      }
      .edge {
        display: flex;
        align-items: center;
        gap: 3px;
        min-width: 0;
      }
      .edge > gpc-typed-value {
        flex: 1;
        min-width: 0;
      }
      .edge input {
        width: 100%;
        min-width: 0;
        height: 30px;
        min-height: 30px;
        padding: 0 8px;
        font-variant-numeric: tabular-nums;
      }
    `
  ];

  constructor() {
    super();
    this.alphaOpen = false;
    this.edgesOpen = false;
    this.onDocPointer = (e) => {
      if (!this.edgesOpen) return;
      const path = e.composedPath();
      const pop = this.renderRoot.querySelector('.edges-popover');
      const trig = this.renderRoot.querySelector('.edges-trigger');
      if (!path.includes(pop) && !path.includes(trig)) this.closeEdgesPopover(false);
    };
    this.onDocKey = (e) => {
      if (!this.edgesOpen || e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      this.closeEdgesPopover(true);
    };
    this.onReposition = () => {
      if (this.edgesOpen) this.positionEdges();
    };
  }

  disconnectedCallback() {
    this.closeEdgesPopover(false);
    super.disconnectedCallback();
  }

  configChanged(old, next) {
    const switched = old.target !== next.target;
    if (switched || next.width?.disabled) this.cancelChildDrafts('gpc-number, gpc-typed-value');
    if (switched || next.color?.disabled) this.cancelChildDrafts('gpc-color');
    if (switched || !next.opacity || next.opacity.disabled) {
      this.cancelChildDrafts('gpc-opacity');
      this.alphaOpen = false;
    }
    if (switched || !(next.width?.edges?.length > 1) || next.width?.disabled) {
      this.closeEdgesPopover(false);
    }
  }

  positionEdges() {
    const trig = this.renderRoot.querySelector('.edges-trigger');
    const pop = this.renderRoot.querySelector('.edges-popover');
    positionFloatingPopover(trig, pop, { align: 'start', gap: 6 });
  }

  async openEdgesPopover() {
    if (this.edgesOpen) return;
    this.edgesOpen = true;
    await this.updateComplete;
    const pop = this.renderRoot.querySelector('.edges-popover');
    if (!pop || !this.isConnected) return;
    if (!pop.matches(':popover-open')) pop.showPopover();
    this.positionEdges();
    document.addEventListener('pointerdown', this.onDocPointer, true);
    document.addEventListener('keydown', this.onDocKey, true);
    window.addEventListener('resize', this.onReposition);
    window.addEventListener('scroll', this.onReposition, true);
  }

  closeEdgesPopover(returnFocus = false) {
    if (!this.edgesOpen) return;
    this.edgesOpen = false;
    document.removeEventListener('pointerdown', this.onDocPointer, true);
    document.removeEventListener('keydown', this.onDocKey, true);
    window.removeEventListener('resize', this.onReposition);
    window.removeEventListener('scroll', this.onReposition, true);
    const pop = this.renderRoot?.querySelector('.edges-popover');
    if (pop?.matches(':popover-open')) pop.hidePopover();
    if (returnFocus) this.renderRoot?.querySelector('.edges-trigger')?.focus({ preventScroll: true });
  }

  toggleEdgesPopover() {
    if (this.edgesOpen) this.closeEdgesPopover(false);
    else this.openEdgesPopover();
  }

  /** Move focus from a host's box diagram to one of its editable edge widths. */
  async focusWidth(property) {
    await this.updateComplete;
    if (this.config.width?.edges?.length > 1 && !this.edgesOpen) {
      await this.openEdgesPopover();
    }
    const input = [...this.renderRoot.querySelectorAll('.edge input')].find(
      (el) => el.dataset.property === property
    );
    if (input) {
      await input.parentElement.updateComplete;
      if (!input.disabled) input.focus();
    }
  }

  renderReset(name, text, field) {
    if (!field?.onReset) return nothing;
    return html`<gpc-reset
      for=${name}
      .config=${{
        label: field.label || text,
        ariaLabel: field.resetAriaLabel,
        onReset: field.onReset,
        disabled: field.disabled
      }}
    ></gpc-reset>`;
  }

  renderWidthControl(field) {
    if (!field.edges) {
      const { onReset: _r, info, ...rest } = field;
      return html`<div class="cell">
        ${this.renderReset('width', field.label || '线宽', field)}
        <gpc-number id="width" compact .config=${{ label: field.label || '线宽', unit: 'px', min: 0, ...rest }}></gpc-number>
        ${info ? html`<gpc-info-hint .config=${info}></gpc-info-hint>` : nothing}
      </div>`;
    }
    if (field.edges.length === 1) {
      const edge = field.edges[0];
      return html`<div class="cell edge">
        <gpc-typed-value compact .config=${edge}>
          <input
            type="text"
            aria-label=${edge.label}
            data-property=${edge.property}
            aria-describedby=${edge.error ? 'error-' + edge.property : nothing}
            spellcheck="false"
          />
        </gpc-typed-value>
        <slot name=${edge.property}></slot>
      </div>`;
    }
    const hasError = field.edges.some((e) => Boolean(e.error));
    return html`<div class="cell">
      <button
        type="button"
        class="edges-trigger"
        aria-haspopup="dialog"
        aria-expanded=${String(this.edgesOpen)}
        aria-label="编辑四边线宽"
        title="点击编辑四边线宽"
        ?disabled=${field.disabled || field.edges.every((e) => e.disabled)}
        @click=${() => this.toggleEdgesPopover()}
      >
        <span class="summary">${edgesSummary(field.edges)}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 2.5h10M3 13.5h10M2.5 4v8M13.5 4v8" />
        </svg>
      </button>
      <div class="gpc-popover edges-popover" popover="manual" role="dialog" aria-label="四边线宽">
        <div class="gpc-popover-head">
          <h4 class="gpc-popover-title">四边线宽</h4>
          <button
            type="button"
            class="gpc-popover-close"
            aria-label="关闭四边线宽"
            @click=${() => this.closeEdgesPopover(true)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>
          </button>
        </div>
        <div class="edges-grid">
          ${field.edges.map(
            (edge) => html`<div class="edge-item">
              <small>${edge.side}</small>
              <div class="edge">
                <gpc-typed-value compact .config=${edge}>
                  <input
                    type="text"
                    aria-label=${edge.label}
                    data-property=${edge.property}
                    aria-describedby=${edge.error ? 'error-' + edge.property : nothing}
                    spellcheck="false"
                  />
                </gpc-typed-value>
                <slot name=${edge.property}></slot>
              </div>
              ${edge.error
                ? html`<gpc-feedback
                    id=${'error-' + edge.property}
                    .config=${{ kind: 'error', text: edge.error }}
                  ></gpc-feedback>`
                : nothing}
            </div>`
          )}
        </div>
      </div>
      ${hasError ? html`<span class="error" aria-hidden="true">!</span>` : nothing}
    </div>`;
  }

  render() {
    const { width, line, color, opacity, target } = this.config;
    if (!width || !line || !color) return nothing;
    const label = color.label || '颜色';
    const parsed = opacity ? readColor(color.value, 'css', this) : null;
    const previewFill =
      color.previewFill || (parsed && opacity?.value != null ? withAlpha(parsed, opacity.value) : undefined);
    const opacityConfig = opacity
      ? {
          ...opacity,
          hideLabel: true,
          color: opacity.color || parsed?.hex
        }
      : null;
    const { onReset: _lineReset, info: lineInfo, ...lineRest } = line;
    const { onReset: _colorReset, info: colorInfo, ...colorRest } = color;
    const hasSlottedColor = Boolean(this.querySelector(':scope > [slot="color-value"]'));
    const singleEdgeError = width.edges?.length === 1 ? width.edges[0].error : '';

    return keyed(
      target,
      html`<div class="group">
        <div class="row-color">
          ${this.renderReset('color', label, color)}
          <div class=${'color-shell' + (hasSlottedColor ? ' slotted' : '')}>
            <gpc-color
              id="color"
              compact
              ?data-swatch=${color.swatchOnly}
              .config=${{ label, format: 'css', hideOpacity: Boolean(opacity), previewFill, ...colorRest }}
            ></gpc-color>
            <slot name="color-value" @slotchange=${() => this.requestUpdate()}></slot>
          </div>
          ${opacity
            ? html`<button
                class="alpha"
                type="button"
                title="调节透明度"
                aria-expanded=${Boolean(this.alphaOpen)}
                ?disabled=${opacity.disabled}
                aria-label=${(opacity.ariaLabel || label + '透明度') +
                ' ' +
                (opacity.value == null ? '混合值' : opacity.value + '%')}
                @click=${() => {
                  this.alphaOpen = !this.alphaOpen;
                }}
              >
                ${opacity.value == null ? '—' : opacity.value + '%'}
              </button>`
            : nothing}
          ${colorInfo ? html`<gpc-info-hint .config=${colorInfo}></gpc-info-hint>` : nothing}
          <slot name="color-tools"></slot>
        </div>
        ${opacityConfig && this.alphaOpen
          ? html`<gpc-opacity class="opacity" .config=${opacityConfig}></gpc-opacity>`
          : nothing}
        <slot class="extra" name="color-note"></slot>
        <div class="row-main">
          ${this.renderWidthControl(width)}
          <div class="cell">
            ${this.renderReset('line', '线型', line)}
            <gpc-select
              id="line"
              compact
              .config=${{ label: '线型', options: strokeLineTypes, lineSample: true, ...lineRest }}
            ></gpc-select>
            ${lineInfo ? html`<gpc-info-hint .config=${lineInfo}></gpc-info-hint>` : nothing}
            <slot name="line-tools"></slot>
          </div>
          <span class="tools"><slot name="width-tools"></slot></span>
        </div>
        ${singleEdgeError
          ? html`<gpc-feedback
              id=${'error-' + width.edges[0].property}
              .config=${{ kind: 'error', text: singleEdgeError }}
            ></gpc-feedback>`
          : nothing}
        <slot class="extra" name="line-note"></slot>
      </div>`
    );
  }
}
register('gpc-stroke', Stroke);
