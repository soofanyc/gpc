import { css, html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PanelControl, chip, register, moveItem } from '../../shared.js';
import '../../inputs/choice.js';

// Compare with row centres so the gaps between rows are valid drop targets too.
function insertionIndex(list, event, from) {
  const bounds = list.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) return null;
  let index = 0;
  for (const [i, row] of Array.from(list.children).entries()) {
    if (i === from) continue;
    const rect = row.getBoundingClientRect();
    const centre = rect.top + rect.height / 2;
    if (i < from ? event.clientY > Math.ceil(centre) : event.clientY >= Math.floor(centre)) index++;
  }
  return index;
}

/** List of host layers in paint order, topmost first. The host supplies layer IDs, previews and creation. */
class FillLayers extends PanelControl {
  static properties = { compact: { type: Boolean, reflect: true } };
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
        border: 1px solid var(--pc-divider);
        border-radius: var(--pc-radius);
      }
      .layer.selected {
        border-color: var(--pc-accent);
        background: var(--pc-tint);
      }
      .layer.target {
        box-shadow: inset 0 2px var(--pc-accent);
      }
      .layer.target.after {
        box-shadow: inset 0 -2px var(--pc-accent);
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
      :host([compact]) .list { gap: 2px; }
      :host([compact]) .layer { gap: 2px; min-height: 32px; padding: 1px 3px; border-color: transparent; }
      :host([compact]) .layer.selected { border-color: var(--pc-accent); }
      :host([compact]) .layer:not(.selected):hover { background: var(--pc-soft); }
      :host([compact]) .item { padding: 4px; gap: 7px; }
      .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .detail { flex: none; margin-inline-start: auto; color: var(--pc-muted); font-size: .84em; }
      .muted .item { color: var(--pc-muted); }
      .muted .chip { opacity: .55; }
      :host([compact]) .chip { width: 14px; height: 12px; border-radius: 3px; }
      .item[data-shape=circle] .chip { width: 12px; border-radius: 50%; }
      .item[data-shape=diamond] .chip { width: 12px; clip-path: polygon(50% 0,100% 50%,50% 100%,0 50%); }
      .item[data-shape=rect] .chip { width: 12px; }
      .item[data-shape=pin] .chip { width: 12px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); }
      :host([compact]) .grip, .visibility { display: grid; place-items: center; flex: none; width: 28px; min-height: 29px; padding: 0; color: var(--pc-muted); }
      .grip:active { cursor: grabbing; }
      .dots { width: 10px; height: 15px; background: radial-gradient(circle at 2.5px 2.5px, currentColor 1.35px, transparent 1.55px) 0 0 / 5px 5px; }
      .visibility svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; }
      gpc-remove { flex: none; --gpc-danger: var(--pc-muted); }
      gpc-remove:hover, gpc-remove:focus-within { --gpc-danger: var(--pc-error); }
      @media (pointer: coarse) {
        :host([compact]) :is(.grip, .visibility, .item) { min-height: 44px; }
        :host([compact]) :is(.grip, .visibility) { width: 44px; }
      }
    `
  ];
  drag = null;
  willUpdate(changed) {
    const previous = changed.get('config');
    if (this.drag && (this.config.disabled ||
        (previous && previous.value?.some((layer, i) => layer.id !== this.config.value?.[i]?.id))))
      this.drag = null;
  }
  disconnectedCallback() {
    this.drag = null;
    super.disconnectedCallback();
  }
  render() {
    const { value = [], selectedId, kinds = [], disabled, onAdd, onSelect, onChange } = this.config;
    const index = value.findIndex((l) => l.id === selectedId);
    const move = (from, to) => {
      if (disabled || to == null || from === to || to < 0 || to >= value.length) return;
      onChange?.(moveItem(value, from, to));
      if (!this.compact) onSelect?.(value[from].id);
    };
    const finish = (e) => {
      const drag = this.drag;
      if (!drag || drag.pointer !== e.pointerId) return;
      this.drag = null;
      this.requestUpdate();
      if (e.type === 'pointerup') move(drag.from, drag.to);
    };
    const start = (e, i) => {
      if (disabled || e.button !== 0 || this.drag) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      this.drag = { from: i, to: i, pointer: e.pointerId };
    };
    return html`<div class="column">
      ${this.heading()}
      <div
        class="list"
        @pointermove=${(e) => {
          if (this.drag?.pointer !== e.pointerId) return;
          const to = insertionIndex(e.currentTarget, e, this.drag.from);
          if (this.drag.to !== to) { this.drag.to = to; this.requestUpdate(); }
        }}
        @keydown=${e => {
          if (e.key === 'Escape' && this.drag) { this.drag = null; this.requestUpdate(); }
        }}
        @pointerup=${finish}
        @pointercancel=${finish}
        @lostpointercapture=${finish}
      >
        ${repeat(
          value,
          (l) => l.id,
          (layer, i) => {
            const name = this.compact && layer.detail ? layer.label + ' · ' + layer.detail : layer.label;
            const toggle = (layer.visible ? '隐藏' : '显示') + name;
            const handle = '拖动' + name + '排序';
            const target = this.drag?.to === i && this.drag.from !== i;
            return html`<div
              class=${`layer ${index === i ? 'selected' : ''} ${this.compact && !layer.visible ? 'muted' : ''} ${target ? (i > this.drag.from ? 'target after' : 'target') : ''}`}
              data-index=${i}
            >
              ${this.compact ? html`<button type="button" class="grip" aria-label=${handle}
                title="上层优先显示。拖动或按 ↑ ↓ 排序" aria-keyshortcuts="ArrowUp ArrowDown"
                ?disabled=${disabled || value.length < 2} @pointerdown=${e => start(e, i)}
                @keydown=${e => {
                  if (!['ArrowUp','ArrowDown'].includes(e.key)) return;
                  e.preventDefault();
                  const to = i + (e.key === 'ArrowUp' ? -1 : 1);
                  move(i, to);
                  if (to >= 0 && to < value.length) this.updateComplete.then(() => this.renderRoot.querySelector(`[data-index="${to}"] .grip`)?.focus());
                }}><i class="dots" aria-hidden="true"></i></button>`
                : html`<span aria-hidden="true" class="grip" title="拖动排序" @pointerdown=${e => start(e, i)}>⠿</span>`}
              <button type="button" class="item" ?disabled=${disabled} aria-label=${name} title=${name} data-shape=${this.compact && layer.shape || nothing}
                aria-pressed=${index === i} @click=${() => onSelect?.(layer.id)}>
                ${chip(layer.preview, layer.previewOpacity)}${this.compact ? html`<span class="name">${layer.label}</span>
                  ${layer.detail ? html`<span class="detail">${layer.detail}</span>` : nothing}` : layer.label}
              </button>
              <button
                type="button"
                class=${this.compact ? 'visibility' : ''} ?disabled=${disabled} aria-label=${toggle} title=${toggle}
                @click=${() =>
                  onChange?.(value.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l)))}
              >
                ${this.compact ? html`<svg viewBox="0 0 24 24" aria-hidden="true">
                  ${layer.visible ? svg`<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>`
                    : svg`<path d="m3 3 18 18M10 5.2a11 11 0 0 1 2-.2c6.5 0 10 7 10 7a20 20 0 0 1-3.3 4.2M6.2 6.2C3.5 8.4 2 12 2 12s3.5 7 10 7c1.7 0 3.1-.4 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>`}
                </svg>` : layer.visible ? '隐藏' : '显示'}
              </button>
              ${this.compact ? html`<gpc-remove .config=${{label:'删除' + name, disabled,
                onRemove:() => onChange?.(value.filter(item => item.id !== layer.id))}}></gpc-remove>` : nothing}
            </div>`;
          }
        )}
      </div>
      <div class="row actions" ?hidden=${this.compact && !kinds.length}>
        ${kinds.length
          ? html`<gpc-select
              class="fill"
              compact
              .config=${{
                label: '添加填充层',
                value: '',
                disabled,
                options: [{ value: '', label: '＋ 添加图层' }, ...kinds.map((k) => ({ value: k.id, label: k.label }))],
                onChange: (type) => {
                  if (type) onAdd?.(type);
                }
              }}
            ></gpc-select>`
          : nothing}
        ${this.compact ? nothing : html`<button
          type="button"
          aria-label="图层上移"
          ?disabled=${disabled || index < 1}
          @click=${() => onChange?.(moveItem(value, index, index - 1))}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="图层下移"
          ?disabled=${disabled || index < 0 || index >= value.length - 1}
          @click=${() => onChange?.(moveItem(value, index, index + 1))}
        >
          ↓
        </button>
        <button
          type="button"
          aria-label="移除选中图层"
          ?disabled=${disabled || index < 0}
          @click=${() => onChange?.(value.filter((l) => l.id !== selectedId))}
        >
          移除
        </button>`}
      </div>
    </div>`;
  }
}
register('gpc-fill-layers', FillLayers);
