import { html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, chip, register } from '../../shared.js';
import './color-input.js';

/** List of stable host IDs and their effective colors. Item-level changes and resets are keyed by ID. */
class ItemColors extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .card {
        border: 1px solid var(--pc-line);
        border-radius: 10px;
        background: var(--pc-bg);
        overflow: hidden;
      }
      .items {
        max-height: 224px;
        overflow: auto;
        overscroll-behavior: contain;
        padding: 5px;
        display: grid;
        gap: 2px;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 6px 8px;
        border: 0;
        border-radius: 7px;
        background: transparent;
        font-size: 12px;
        text-align: start;
      }
      .item:hover:enabled {
        background: var(--pc-soft);
      }
      .item[aria-pressed='true'],
      .item[aria-pressed='true']:hover:enabled {
        background: var(--pc-tint);
        font-weight: 500;
      }
      .item .chip {
        width: 18px;
        height: 18px;
        border: 0;
        border-radius: 4px;
        box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 18%, transparent);
      }
      .item[aria-pressed='true'] .chip {
        box-shadow: 0 0 0 1.5px var(--pc-tint), 0 0 0 3px var(--pc-accent);
      }
      .label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .hex {
        flex: none;
        font: 11px/1 ui-monospace, SFMono-Regular, Consolas, monospace;
        color: var(--pc-muted);
        opacity: 0.78;
      }
      .tag {
        flex: none;
        padding: 2px 6px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 500;
        line-height: 1.2;
        background: color-mix(in srgb, var(--pc-accent) 14%, transparent);
        color: var(--pc-accent);
      }
      .tag.fixed {
        background: var(--pc-soft);
        color: var(--pc-muted);
        border: 1px solid var(--pc-line);
      }
      .editor {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 9px;
        border-top: 1px solid var(--pc-line);
        background: var(--pc-soft);
      }
      .active-chip {
        flex: none;
        max-width: 84px;
        padding: 3px 7px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
        font-size: 11px;
        color: var(--pc-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .editor gpc-color {
        flex: 1;
        min-width: 0;
      }
      @media (pointer: coarse) {
        .item { min-height: 40px; }
      }
    `
  ];
  selectedId = null;
  render() {
    const { items = [], disabled, onChange, onReset, onPreview } = this.config;
    const item = items.find((i) => i.id === (this.config.selectedId ?? this.selectedId)) || items[0];
    return html`<div class="column">
      ${this.heading(false)}
      <div class="card">
        <div class="items">
          ${items.map(
            (i) =>
              html`<button
                type="button"
                class="item"
                ?disabled=${disabled}
                aria-pressed=${i === item}
                @click=${() => {
                  this.selectedId = i.id;
                  this.config.onSelect?.(i.id);
                  this.requestUpdate();
                }}
              >
                ${chip(i.color)}<span class="label">${i.label}</span>${i.overridden
                  ? html`<span class="tag">已改</span>`
                  : i.source
                    ? html`<span class="tag fixed">${i.source}</span>`
                    : html`<span class="hex">${i.color}</span>`}
              </button>`
          )}
        </div>
        ${item
          ? keyed(
              item.id,
              html`<div class="editor">
                <span class="active-chip" title=${item.label}>${item.label}</span>
                <gpc-color compact
                  .config=${{
                    label: item.label,
                    value: item.color,
                    disabled,
                    swatches: items.map(i => i.color),
                    onRestore: !item.overridden && onReset ? () => this.config.onReset?.(item.id) : undefined,
                    onChange: (v) => onChange?.(item.id, v),
                    onPreview: onPreview ? (v) => onPreview(item.id, v) : undefined
                  }}
                ></gpc-color>
                ${item.overridden && onReset
                  ? html`<gpc-reset .config=${{label: item.label, disabled, onReset: () => onReset(item.id)}}></gpc-reset>`
                  : nothing}
              </div>`
            )
          : nothing}
      </div>
    </div>`;
  }
}
register('gpc-item-colors', ItemColors);
