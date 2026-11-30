import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../shared.js';
import '../inspector/actions.js';
import '../inspector/fields.js';
import './typed.js';

export const boxHorizontalOptions = { left: '左', center: '中', right: '右' };
export const boxVerticalOptions = { top: '上', middle: '中', bottom: '下' };

export const boxAnchorPositions = [
  { id: 'left-top', horizontal: 'left', vertical: 'top', label: '左上', description: '左上角' },
  { id: 'center-top', horizontal: 'center', vertical: 'top', label: '顶部居中', description: '顶部居中' },
  { id: 'right-top', horizontal: 'right', vertical: 'top', label: '右上', description: '右上角' },
  { id: 'left-middle', horizontal: 'left', vertical: 'middle', label: '左侧居中', description: '左侧居中' },
  { id: 'center-middle', horizontal: 'center', vertical: 'middle', label: '居中', description: '画布居中' },
  { id: 'right-middle', horizontal: 'right', vertical: 'middle', label: '右侧居中', description: '右侧居中' },
  { id: 'left-bottom', horizontal: 'left', vertical: 'bottom', label: '左下', description: '左下角' },
  { id: 'center-bottom', horizontal: 'center', vertical: 'bottom', label: '底部居中', description: '底部居中' },
  { id: 'right-bottom', horizontal: 'right', vertical: 'bottom', label: '右下', description: '右下角' }
];

const EDGE_DEFS = [
  ['left', '左侧'],
  ['top', '顶部'],
  ['right', '右侧'],
  ['bottom', '底部']
];

/** Universal 2D box positioning: 3x3 9-point anchor matrix + optional collapsible 4-edge offset editor. */
class BoxPosition extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host {
        container-type: inline-size;
      }
      .group {
        display: grid;
        gap: 8px;
        min-width: 0;
      }
      .anchor-card {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .anchor-card.compact {
        justify-content: space-between;
      }
      .matrix {
        display: grid;
        grid-template-columns: repeat(3, 18px);
        grid-template-rows: repeat(3, 18px);
        gap: 3px;
        padding: 4px;
        border: 1px solid var(--pc-divider);
        border-radius: var(--pc-radius);
        background: var(--pc-soft);
        flex: none;
      }
      .matrix button {
        display: grid;
        place-items: center;
        width: 18px;
        height: 18px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        transition: background-color 120ms ease;
      }
      .matrix button::after {
        content: '';
        width: 4px;
        height: 4px;
        border-radius: 999px;
        background: var(--pc-muted);
        transition: background-color 120ms ease, transform 100ms ease;
      }
      .matrix button:hover:enabled {
        background: var(--pc-tint);
      }
      .matrix button:hover:enabled::after {
        background: var(--pc-accent);
        transform: scale(1.2);
      }
      .matrix button[aria-pressed='true'] {
        background: var(--pc-accent);
      }
      .matrix button[aria-pressed='true']::after {
        background: var(--pc-action-ink);
        transform: scale(1.15);
      }
      .meta {
        display: grid;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .title-row {
        display: flex;
        align-items: center;
        gap: 3px;
        min-width: 0;
        font-size: 0.92em;
        color: var(--pc-ink);
        font-weight: 500;
      }
      .title-row > gpc-reset {
        margin-inline-start: -4px;
      }
      .readout {
        font-size: 0.86em;
        color: var(--pc-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .coords {
        font: 11px/1.4 ui-monospace, SFMono-Regular, Consolas, monospace;
        color: var(--pc-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      details.edges {
        border-top: 1px solid var(--pc-line);
        padding-top: 6px;
        min-width: 0;
      }
      details.edges > summary {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: var(--pc-muted);
        cursor: pointer;
        user-select: none;
        list-style: none;
      }
      details.edges > summary::-webkit-details-marker {
        display: none;
      }
      details.edges > summary::before {
        content: '';
        width: 0;
        height: 0;
        border-style: solid;
        border-width: 4px 0 4px 5px;
        border-color: transparent transparent transparent currentColor;
        transition: transform 140ms ease;
        flex-shrink: 0;
      }
      details.edges[open] > summary::before {
        transform: rotate(90deg);
      }
      details.edges > summary:hover {
        color: var(--pc-ink);
      }
      .edge-dot {
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: var(--pc-accent);
        flex-shrink: 0;
      }
      .edge-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        padding-top: 8px;
        min-width: 0;
      }
      .cell {
        min-width: 0;
      }
      @container (max-width: 220px) {
        .edge-grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      @media (pointer: coarse) {
        .matrix {
          grid-template-columns: repeat(3, 28px);
          grid-template-rows: repeat(3, 28px);
        }
        .matrix button {
          width: 28px;
          height: 28px;
          min-height: 28px;
        }
      }
    `
  ];

  configChanged(old, next) {
    if (old.target !== next.target || next.disabled) {
      this.cancelChildDrafts('gpc-typed-value');
    }
  }

  /** Cancel drafts on nested edge offset inputs. */
  cancelDraft() {
    this.cancelChildDrafts('gpc-typed-value');
  }

  mergeDisabled(field) {
    return field && this.config.disabled ? { ...field, disabled: true } : field;
  }

  renderMatrix(label, activeId, disabled, onChange) {
    return html`<div class="matrix" role="group" aria-label=${label} data-part="matrix">
      ${boxAnchorPositions.map(
        (pos) => html`<button
          type="button"
          data-anchor=${pos.id}
          aria-label=${pos.label}
          title=${pos.label}
          aria-pressed=${String(pos.id === activeId)}
          ?disabled=${disabled}
          @click=${() => !disabled && onChange?.({ horizontal: pos.horizontal, vertical: pos.vertical })}
        ></button>`
      )}
    </div>`;
  }

  render() {
    const {
      target,
      label = '位置',
      value,
      onChange,
      onReset,
      resetAriaLabel,
      info,
      summary,
      customOffset = false,
      edges,
      compact = false,
      edgesLabel = '精确边距',
      edgesOpen,
      disabled = false
    } = this.config;

    const edgeEntries = !compact && edges
      ? EDGE_DEFS.map(([key, fallbackLabel]) => [key, fallbackLabel, this.mergeDisabled(edges[key])]).filter(([, , cfg]) => Boolean(cfg))
      : [];
    const hasMatrix = Boolean(value || onChange);
    if (!hasMatrix && !edgeEntries.length) return nothing;

    const h = value?.horizontal ?? 'left';
    const v = value?.vertical ?? 'top';
    const active = boxAnchorPositions.find((p) => p.horizontal === h && p.vertical === v) ?? boxAnchorPositions[0];
    const hasEdgeOverride = edgeEntries.some(([, , cfg]) => Boolean(cfg.onReset));
    const activeText = customOffset ? `${active.description}（精确边距）` : active.description;

    const resetNode = onReset
      ? html`<gpc-reset
          .config=${{
            label,
            ariaLabel: resetAriaLabel ?? `${label}，还原原稿`,
            disabled,
            onReset: () => {
              this.cancelDraft();
              onReset();
            }
          }}
        ></gpc-reset>`
      : nothing;

    return keyed(
      target,
      html`<div class="group" part="group">
        ${hasMatrix
          ? compact
            ? html`<div class="anchor-card compact" data-part="anchors">
                <div class="meta">
                  <div class="title-row">
                    ${resetNode}<span>${label}</span>${info ? html`<gpc-info-hint .config=${info}></gpc-info-hint>` : nothing}
                  </div>
                  <div class="readout" data-part="readout">${activeText}</div>
                </div>
                ${this.renderMatrix(label, active.id, disabled, onChange)}
              </div>`
            : html`<div class="anchor-card" data-part="anchors">
                ${this.renderMatrix(label, active.id, disabled, onChange)}
                <div class="meta">
                  <div class="title-row">
                    ${resetNode}<span data-part="readout">${activeText}</span>${info ? html`<gpc-info-hint .config=${info}></gpc-info-hint>` : nothing}
                  </div>
                  ${summary ? html`<div class="coords" data-part="summary" title=${summary}>${summary}</div>` : nothing}
                </div>
              </div>`
          : nothing}
        ${edgeEntries.length
          ? html`<details class="edges" ?open=${Boolean(edgesOpen)}>
              <summary>
                <span>${edgesLabel}</span>
                ${hasEdgeOverride ? html`<span class="edge-dot" aria-hidden="true"></span>` : nothing}
              </summary>
              <div class="edge-grid">
                ${edgeEntries.map(
                  ([key, fallbackLabel, cfg]) => html`<div class="cell" data-part=${'edge-' + key}>
                    <gpc-typed-value .config=${{ label: fallbackLabel, ...cfg }}></gpc-typed-value>
                  </div>`
                )}
              </div>
            </details>`
          : nothing}
      </div>`
    );
  }
}

register('gpc-box-position', BoxPosition);
