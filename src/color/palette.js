import { html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, chip, register, moveItem } from '../shared.js';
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
    const { items = [], onChange, onReset, onPreview } = this.config;
    const item = items.find((i) => i.id === (this.config.selectedId ?? this.selectedId)) || items[0];
    return html`<div class="column">
      ${this.heading(false)}
      <div class="items">
        ${items.map(
          (i) =>
            html`<button
              class="item"
              aria-pressed=${i === item}
              @click=${() => {
                this.selectedId = i.id;
                this.config.onSelect?.(i.id);
                this.requestUpdate();
              }}
            >
              ${chip(i.color)}<span>${i.label}</span
              ><small>${i.source || (i.overridden ? '单项设置' : '跟随色板')}</small>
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
                onChange: (v) => onChange(item.id, v),
                onReset: item.overridden && onReset ? () => onReset(item.id) : undefined,
                onPreview: onPreview ? (v) => onPreview(item.id, v) : undefined
              }}
            ></gpc-color>`
          )
        : nothing}
    </div>`;
  }
}

/** Presets and ordered colors. Emits an array, preserving the display order. */
class Palette extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .choices {
        display: grid;
        gap: 4px;
      }
      .preset {
        display: flex;
        gap: 10px;
        align-items: center;
        text-align: start;
      }
      .strip {
        display: flex;
        flex: none;
        width: 66px;
        height: 15px;
        border-radius: 3px;
        overflow: hidden;
      }
      .strip i {
        flex: 1;
      }
      .chips {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
      }
      .swatch {
        padding: 3px;
        width: 31px;
        height: 31px;
        display: grid;
        place-items: center;
      }
      .swatch[aria-pressed='true'] {
        outline: 2px solid var(--pc-accent);
        outline-offset: 1px;
      }
      .actions {
        flex-wrap: wrap;
      }
      .note {
        color: var(--pc-muted);
        font-size: 0.85em;
      }
    `
  ];
  index = 0;
  change(next, index) {
    this.index = index;
    this.config.onChange(next);
    this.requestUpdate();
  }
  render() {
    const {
      value = [],
      presets = [],
      ramp = false,
      editable = false,
      label = '色板',
      onChange,
      onPreview
    } = this.config;
    const index = Math.min(this.index, Math.max(0, value.length - 1));
    const selected = (p) =>
      p.colors.length === value.length &&
      p.colors.every((c, i) => c.toLowerCase() === String(value[i]).toLowerCase());
    const replace = (v) => value.map((c, i) => (i === index ? v : c));
    return html`<div class="column">
      ${this.heading()}
      <div class="choices" role="group" aria-label=${label}>
        ${presets.map(
          (p) =>
            html`<button
              class="preset"
              aria-pressed=${selected(p)}
              @click=${() => {
                this.index = 0;
                onChange([...p.colors]);
                this.requestUpdate();
              }}
            >
              <span
                class="strip"
                style=${ramp ? 'background:linear-gradient(to right,' + p.colors.join(',') + ')' : ''}
                >${ramp ? nothing : p.colors.map((c) => html`<i style=${'background:' + c}></i>`)}</span
              >
              <span class="fill">${p.label}</span>${selected(p)
                ? html`<span aria-hidden="true">✓</span>`
                : nothing}
            </button>`
        )}
      </div>
      ${!presets.some(selected) && value.length ? html`<div class="note">当前色板</div>` : nothing}
      ${editable
        ? html`<div class="chips" aria-label="色板顺序">
              ${value.map(
                (c, i) =>
                  html`<button
                    class="swatch"
                    aria-label=${'选择第 ' + (i + 1) + ' 色'}
                    aria-pressed=${i === index}
                    @click=${() => {
                      this.index = i;
                      this.requestUpdate();
                    }}
                  >
                    ${chip(c)}
                  </button>`
              )}
            </div>
            ${value.length
              ? keyed(
                  index,
                  html`<gpc-color
                    .config=${{
                      label: '第 ' + (index + 1) + ' 色',
                      value: value[index],
                      onChange: (v) => onChange(replace(v)),
                      onPreview: onPreview ? (v) => onPreview(replace(v)) : undefined
                    }}
                  ></gpc-color>`
                )
              : nothing}
            <div class="row actions">
              <button
                @click=${() => {
                  const next = [...value];
                  const at = value.length ? index + 1 : 0;
                  next.splice(at, 0, '#568fe0');
                  this.change(next, at);
                }}
              >
                添加颜色
              </button>
              <button
                ?disabled=${index === 0}
                aria-label="向前移色"
                @click=${() => this.change(moveItem(value, index, index - 1), index - 1)}
              >
                ←
              </button>
              <button
                ?disabled=${index >= value.length - 1}
                aria-label="向后移色"
                @click=${() => this.change(moveItem(value, index, index + 1), index + 1)}
              >
                →
              </button>
              <button
                ?disabled=${value.length <= 1}
                aria-label="删除选中色"
                @click=${() =>
                  this.change(
                    value.filter((_, i) => i !== index),
                    Math.max(0, index - 1)
                  )}
              >
                删除
              </button>
            </div>`
        : nothing}
    </div>`;
  }
}
register('gpc-item-colors', ItemColors);
register('gpc-palette', Palette);
