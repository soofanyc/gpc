import { html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, chip, register } from '../shared.js';
import './color-input.js';

/** List of stable host IDs and their effective colors. Item-level changes and resets are keyed by ID. */
class ItemColors extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .items {
        display: grid;
        gap: 4px;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 7px;
        text-align: start;
        width: 100%;
      }
      small {
        color: var(--pc-muted);
        margin-inline-start: auto;
      }
    `
  ];
  selectedId = null;
  render() {
    const { items = [], disabled, onChange, onReset, onPreview } = this.config;
    const item = items.find((i) => i.id === (this.config.selectedId ?? this.selectedId)) || items[0];
    return html`<div class="column">
      ${this.heading(false)}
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
              ${chip(i.color)}<span>${i.label}</span
              ><small>${i.source || (i.overridden ? '单项设置' : '图表原色')}</small>
            </button>`
        )}
      </div>
      ${item
        ? keyed(
            item.id,
            html`<gpc-color
              .config=${{
                label: item.label,
                value: item.color,
                disabled,
                swatches: items.map(i => i.color),
                onRestore: !item.overridden && onReset ? () => this.config.onReset?.(item.id) : undefined,
                onChange: (v) => onChange?.(item.id, v),
                onReset: item.overridden && onReset ? () => onReset(item.id) : undefined,
                onPreview: onPreview ? (v) => onPreview(item.id, v) : undefined
              }}
            ></gpc-color>`
          )
        : nothing}
    </div>`;
  }
}
register('gpc-item-colors', ItemColors);
