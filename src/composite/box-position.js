import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../shared.js';
import '../inputs/choice.js';
import './typed.js';

export const boxHorizontalOptions = { left: '左', center: '中', right: '右' };
export const boxVerticalOptions = { top: '上', middle: '中', bottom: '下' };

const EDGE_DEFS = [
  ['left', '左侧'],
  ['top', '顶部'],
  ['right', '右侧'],
  ['bottom', '底部']
];

/** Universal box anchoring (horizontal/vertical quick anchors) + collapsible 4-edge offset editor. */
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
      .anchors {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        align-items: end;
        min-width: 0;
      }
      .anchors.single {
        grid-template-columns: minmax(0, 1fr);
      }
      .cell {
        min-width: 0;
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
      @container (max-width: 240px) {
        .anchors,
        .edge-grid {
          grid-template-columns: minmax(0, 1fr);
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

  render() {
    const { target, horizontal, vertical, edges, compact, edgesLabel = '精确边距', edgesOpen } = this.config;
    const h = this.mergeDisabled(horizontal);
    const v = this.mergeDisabled(vertical);
    const edgeEntries = !compact && edges
      ? EDGE_DEFS.map(([key, fallbackLabel]) => [key, fallbackLabel, this.mergeDisabled(edges[key])]).filter(([, , cfg]) => Boolean(cfg))
      : [];
    if (!h && !v && !edgeEntries.length) return nothing;

    const hasEdgeOverride = edgeEntries.some(([, , cfg]) => Boolean(cfg.onReset));
    const singleAnchor = Boolean(h) !== Boolean(v);

    return keyed(
      target,
      html`<div class="group" part="group">
        ${h || v
          ? html`<div class=${'anchors' + (singleAnchor ? ' single' : '')}>
              ${h
                ? html`<div class="cell" data-part="horizontal">
                    <gpc-segments .config=${{ label: '水平位置', options: boxHorizontalOptions, ...h }}></gpc-segments>
                  </div>`
                : nothing}
              ${v
                ? html`<div class="cell" data-part="vertical">
                    <gpc-segments .config=${{ label: '垂直位置', options: boxVerticalOptions, ...v }}></gpc-segments>
                  </div>`
                : nothing}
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
