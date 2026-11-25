import { css, html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PanelControl, chip, register, moveItem } from '../shared.js';

/** List of host layers in paint order, topmost first. The host supplies layer IDs, previews and creation. */
class FillLayers extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .list {
        display: grid;
        gap: 4px;
      }
      .layer {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 3px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
      }
      .layer.selected {
        border-color: var(--pc-accent);
        background: var(--pc-tint);
      }
      .layer.target {
        box-shadow: inset 0 2px var(--pc-accent);
      }
      .layer button {
        border: 0;
        background: transparent;
      }
      .item {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 6px;
        text-align: start;
        overflow-wrap: anywhere;
      }
      .grip {
        touch-action: none;
        cursor: grab;
        user-select: none;
        padding: 5px;
      }
      .actions {
        flex-wrap: wrap;
      }
    `
  ];
  drag = null;
  willUpdate(changed) {
    const previous = changed.get('config');
    if (previous && previous.value !== this.config.value) this.drag = null;
  }
  render() {
    const { value = [], selectedId, kinds = [], onAdd, onSelect, onChange } = this.config;
    const index = value.findIndex((l) => l.id === selectedId);
    const finish = (e) => {
      const drag = this.drag;
      if (!drag || drag.pointer !== e.pointerId) return;
      this.drag = null;
      this.requestUpdate();
      if (e.type === 'pointercancel' || drag.to == null || drag.from === drag.to) return;
      onChange(moveItem(value, drag.from, drag.to));
      onSelect(value[drag.from].id);
    };
    return html`<div class="column">
      ${this.heading()}
      <div
        class="list"
        @pointermove=${(e) => {
          if (this.drag?.pointer !== e.pointerId) return;
          const row = this.renderRoot.elementFromPoint(e.clientX, e.clientY)?.closest('[data-index]');
          this.drag.to = row ? Number(row.dataset.index) : null;
          this.requestUpdate();
        }}
        @pointerup=${finish}
        @pointercancel=${finish}
      >
        ${repeat(
          value,
          (l) => l.id,
          (layer, i) =>
            html`<div
              class=${`layer ${index === i ? 'selected' : ''} ${this.drag?.to === i ? 'target' : ''}`}
              data-index=${i}
            >
              <span
                aria-hidden="true"
                class="grip"
                title="拖动排序"
                @pointerdown=${(e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  this.drag = { from: i, to: i, pointer: e.pointerId };
                }}
                >⠿</span
              >
              <button class="item" aria-pressed=${index === i} @click=${() => onSelect(layer.id)}>
                ${chip(layer.preview, layer.previewOpacity)}${layer.label}
              </button>
              <button
                aria-label=${(layer.visible ? '隐藏' : '显示') + layer.label}
                @click=${() =>
                  onChange(value.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l)))}
              >
                ${layer.visible ? '隐藏' : '显示'}
              </button>
            </div>`
        )}
      </div>
      <div class="row actions">
        ${kinds.length
          ? html`<select
              class="fill"
              aria-label="添加填充层"
              @change=${(e) => {
                const type = e.target.value;
                e.target.value = '';
                if (type) onAdd(type);
              }}
            >
              <option value="">＋ 添加图层</option>
              ${kinds.map((k) => html`<option value=${k.id}>${k.label}</option>`)}
            </select>`
          : nothing}
        <button
          aria-label="图层上移"
          ?disabled=${index < 1}
          @click=${() => onChange(moveItem(value, index, index - 1))}
        >
          ↑
        </button>
        <button
          aria-label="图层下移"
          ?disabled=${index < 0 || index >= value.length - 1}
          @click=${() => onChange(moveItem(value, index, index + 1))}
        >
          ↓
        </button>
        <button
          aria-label="移除选中图层"
          ?disabled=${index < 0}
          @click=${() => onChange(value.filter((l) => l.id !== selectedId))}
        >
          移除
        </button>
      </div>
    </div>`;
  }
}
register('gpc-fill-layers', FillLayers);
