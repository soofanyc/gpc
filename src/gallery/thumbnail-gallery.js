import { css, html, nothing } from 'lit';
import { guard } from 'lit/directives/guard.js';
import { repeat } from 'lit/directives/repeat.js';
import { PanelControl, register } from '../shared.js';

/**
 * Thumbnail chooser. Set config.items to {id, label, src?, title?} entries and config.value to the
 * selected ID. renderPreview(item) can supply a DOM node. onChange(id) applies a choice.
 */
export class ThumbnailGallery extends PanelControl {
  static properties = { opened: { state: true } };
  static styles = [
    PanelControl.styles,
    css`
      :host {
        --columns: 4;
      }
      .source {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }
      .trigger {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 6px;
        text-align: start;
        flex: 1;
        min-width: 0;
      }
      .trigger .thumb {
        width: 54px;
        height: 38px;
        border-radius: 4px;
        flex: none;
      }
      .copy {
        display: grid;
        gap: 2px;
        flex: 1;
        min-width: 0;
      }
      .name,
      .detail {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .detail,
      .action {
        color: var(--pc-muted);
        font-size: 0.85em;
      }
      .action {
        flex: none;
        padding-right: 4px;
      }
      .thumb {
        display: grid;
        place-items: center;
        overflow: hidden;
        background: var(--pc-soft);
      }
      .thumb > img,
      .thumb > :first-child {
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        object-fit: contain;
      }
      .thumb > span.empty {
        display: grid;
        place-items: center;
        color: var(--pc-muted);
      }
      dialog {
        position: fixed;
        padding: 0;
        width: min(720px, calc(100% - 32px));
        max-width: none;
        max-height: min(85dvh, 740px);
        border: 1px solid var(--pc-line);
        border-radius: 14px;
        background: var(--pc-bg);
        color: inherit;
        font: inherit;
        box-shadow: 0 20px 80px #06161755;
        overflow: hidden;
      }
      dialog[open] {
        display: flex;
        flex-direction: column;
      }
      dialog::backdrop {
        background: rgba(7, 20, 24, 0.55);
      }
      .modal-head,
      footer {
        display: flex;
        flex: none;
        align-items: center;
        gap: 10px;
        padding: 14px 18px;
      }
      .modal-head {
        justify-content: space-between;
        border-bottom: 1px solid var(--pc-line);
      }
      .modal-head h2 {
        font-size: 1.1em;
        margin: 0;
      }
      .count,
      .empty-list {
        color: var(--pc-muted);
      }
      .modal-head button {
        border: 0;
        background: transparent;
        font-size: 1.3em;
        line-height: 1;
      }
      .body {
        padding: 14px 18px;
        overflow: auto;
        overscroll-behavior: contain;
        min-height: 0;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
        gap: 9px;
      }
      .tile {
        display: grid;
        gap: 5px;
        text-align: start;
        min-width: 0;
        padding: 5px;
        position: relative;
      }
      .tile .thumb {
        width: 100%;
        aspect-ratio: 2.05;
        border-radius: 3px;
      }
      .tile .name {
        padding: 0 3px 3px;
        font-size: 0.89em;
      }
      .tile[aria-pressed='true']::after {
        content: '✓';
        position: absolute;
        top: 7px;
        right: 7px;
        border-radius: 50%;
        width: 17px;
        height: 17px;
        display: grid;
        place-items: center;
        color: var(--pc-bg);
        background: var(--pc-accent);
        font: bold 12px/1 system-ui;
      }
      footer {
        justify-content: flex-end;
        border-top: 1px solid var(--pc-line);
      }
      .primary {
        background: var(--pc-accent);
        border-color: var(--pc-accent);
        color: var(--pc-bg);
      }
      .primary:hover:enabled {
        background: var(--pc-accent);
        filter: brightness(1.07);
      }
      @media (max-width: 560px) {
        dialog {
          width: calc(100% - 16px);
          max-height: 92dvh;
        }
        .body,
        .modal-head,
        footer {
          padding: 10px;
        }
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `
  ];

  get items() {
    return this.config.items ?? [];
  }
  get current() {
    return this.items.find((item) => item.id === this.config.value);
  }
  get selectedId() {
    return this.current?.id;
  }
  get title() {
    return this.config.title ?? '选择' + (this.config.label || '项目');
  }
  get action() {
    return this.current ? '切换' : '选择';
  }
  get count() {
    return this.items.length + ' 项';
  }

  updated(changes) {
    if (this.opened && changes.has('config') &&
      (this.openScope !== this.config.scope ||
        this.openValue !== this.valueId(this.config.value) ||
        this.config.disabled)) this.close();
  }
  valueId(value) {
    return typeof value === 'object' ? value?.id : value;
  }

  async open() {
    if (this.config.disabled || this.opened) return;
    this.openScope = this.config.scope;
    this.openValue = this.valueId(this.config.value);
    this.opened = true;
    await this.updateComplete;
    if (!this.opened || !this.isConnected) return;
    const dialog = this.renderRoot.querySelector('dialog');
    dialog.showModal();
    (
      dialog.querySelector('[data-initial-focus]') ??
      dialog.querySelector('[aria-pressed="true"]') ??
      dialog.querySelector('.tile') ??
      dialog.querySelector('button')
    ).focus();
  }
  close() {
    this.renderRoot?.querySelector('dialog[open]')?.close();
    this.opened = false;
  }
  dismiss() {
    this.close();
  }
  disconnectedCallback() {
    this.close();
    super.disconnectedCallback();
  }
  choose(item) {
    this.close();
    if (item.id !== this.config.value) this.config.onChange?.(item.id);
  }
  preview(item) {
    if (!item) return html`<span class="empty" aria-hidden="true">＋</span>`;
    return guard(
      [item, this.config.renderPreview],
      () =>
        this.config.renderPreview?.(item) ??
        (item.thumbnail || item.src ? html`<img src=${item.thumbnail || item.src} alt="" />` : nothing)
    );
  }
  moveFocus(event) {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    const grid = event.currentTarget,
      tiles = [...grid.querySelectorAll('.tile')];
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const index = tiles.indexOf(tile);
    const next = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - columns,
      ArrowDown: index + columns,
      Home: 0,
      End: tiles.length - 1
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tiles[Math.max(0, Math.min(tiles.length - 1, next))].focus();
  }
  tiles(items) {
    return html`<div class="grid" role="group" aria-label="缩略图画廊" @keydown=${this.moveFocus}>
      ${repeat(
        items,
        (item) => item.id,
        (item) =>
          html`<button
            type="button"
            class="tile"
            title=${item.title || item.label}
            aria-label=${item.title || item.label}
            aria-pressed=${String(item.id === this.selectedId)}
            @click=${() => this.choose(item)}
          >
            <span class="thumb" aria-hidden="true">${this.preview(item)}</span
            ><span class="name">${item.label}</span>
          </button>`
      )}
    </div>`;
  }
  toolbar() {
    return nothing;
  }
  body() {
    return this.items.length ? this.tiles(this.items) : html`<p class="empty-list">暂无可选项目。</p>`;
  }
  footer() {
    return nothing;
  }
  render() {
    const { label = '', disabled, onRemove, hint, dialogOnly } = this.config;
    const item = this.current;
    const detail = item?.path || hint;
    return html`${dialogOnly ? nothing : html`<div class="column">
        <div class="heading">
          <span>${label}</span> ${item && onRemove
            ? html`<button
                class="subtle"
                aria-label=${'移除' + label}
                ?disabled=${disabled}
                @click=${() => onRemove()}
              >
                移除
              </button>`
            : nothing}
        </div>
        <div class="source">
          <button
            type="button"
            class="trigger"
            aria-haspopup="dialog"
            aria-expanded=${String(!!this.opened)}
            aria-label=${item ? this.action + label + '，当前为' + item.label : this.action + label}
            ?disabled=${disabled}
            @click=${this.open}
          >
            <span class="thumb" aria-hidden="true">${this.preview(item)}</span>
            <span class="copy"
              ><span class="name">${item?.label || '尚未选择'}</span> ${detail
                ? html`<span class="detail" title=${detail}>${detail}</span>`
                : nothing}</span
            >
            <span class="action">${this.action} ›</span>
          </button>
        </div>
      </div>`}
      <dialog
        aria-labelledby="gallery-title"
        @cancel=${(event) => {
          event.preventDefault();
          this.dismiss();
        }}
        @click=${(event) => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            this.dismiss();
        }}
      >
        ${this.opened
          ? html`<div class="modal-head">
                <div>
                  <h2 id="gallery-title">${this.title}</h2>
                  <small class="count">${this.count}</small>
                </div>
                <button type="button" aria-label="关闭" @click=${this.dismiss}>×</button>
              </div>
              ${this.toolbar()}
              <div class="body">${this.body()}</div>
              ${this.footer()}`
          : nothing}
      </dialog>`;
  }
}

register('gpc-thumbnail-gallery', ThumbnailGallery);
