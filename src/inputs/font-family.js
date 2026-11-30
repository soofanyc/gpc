import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { register } from '../shared.js';
import { InputField } from './field.js';

export const fontFamilyPresets = [
  {
    group: '无衬线 · 通用数据',
    items: [
      { label: '系统无衬线', value: 'sans-serif', sample: 'Aa 123 中文' },
      {
        label: '苹方 / 思源黑 / 微软雅黑',
        value: '"PingFang SC", "Source Han Sans CN", "Microsoft YaHei", sans-serif',
        sample: 'Aa 123 中文'
      },
      { label: '微软雅黑', value: '"Microsoft YaHei", sans-serif', sample: 'Aa 123 中文' },
      { label: 'Helvetica / Arial', value: '"Helvetica Neue", Arial, sans-serif', sample: 'Aa 12345' }
    ]
  },
  {
    group: '衬线 · 报告与出版',
    items: [
      { label: '系统衬线', value: 'serif', sample: 'Aa 123 中文' },
      { label: '宋体 / Songti SC', value: '"Songti SC", "SimSun", serif', sample: 'Aa 123 中文' },
      { label: 'Georgia 衬线', value: 'Georgia, "Times New Roman", serif', sample: 'Aa 12345' }
    ]
  },
  {
    group: '等宽 · 指标与代码',
    items: [
      {
        label: '系统等宽',
        value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        sample: '012345.67'
      },
      { label: '等宽数字 (monospace)', value: 'monospace', sample: '012345.67' }
    ]
  }
];

function primaryName(stack, groups) {
  const raw = String(stack ?? '').trim();
  if (!raw) return '系统默认';
  for (const g of groups) {
    const hit = g.items.find((i) => i.value === raw);
    if (hit) return hit.label;
  }
  const first = raw.split(',')[0].trim().replace(/^["']|["']$/g, '');
  return first || raw;
}

/** Font family picker with font-face preview, hover live preview, and custom CSS font stack entry. */
class FontFamilyField extends InputField {
  static properties = {
    open: { state: true },
    query: { state: true }
  };
  static styles = [
    InputField.styles,
    css`
      .trigger {
        width: 100%;
        height: 30px;
        min-height: 30px;
        padding: 0 8px 0 6px;
        display: flex;
        align-items: center;
        gap: 7px;
        border: 1px solid var(--pc-field-border);
        border-radius: var(--pc-radius);
        background: var(--pc-field-bg);
        text-align: left;
        transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
      }
      .trigger:hover:enabled {
        background: var(--pc-field-hover);
        border-color: var(--pc-field-hover-border);
      }
      .trigger[aria-expanded='true'],
      .trigger:focus-visible {
        outline: 0;
        background: var(--pc-bg);
        border-color: var(--pc-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent);
      }
      .glyph {
        width: 18px;
        height: 18px;
        border-radius: 4px;
        background: var(--pc-bg);
        color: var(--pc-muted);
        font-size: 11px;
        display: grid;
        place-items: center;
        flex: none;
      }
      .name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .chev {
        width: 13px;
        height: 13px;
        color: var(--pc-muted);
        flex: none;
      }
      .popover {
        margin: 0;
        padding: 0;
        position: fixed;
        inset: auto;
        width: 288px;
        max-width: calc(100vw - 16px);
        border: 1px solid var(--pc-line);
        border-radius: 10px;
        background: var(--pc-popup);
        color: inherit;
        box-shadow: var(--pc-shadow-floating);
        overflow: hidden;
      }
      .popover:not(:popover-open) {
        display: none;
      }
      .search {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 9px;
        border-bottom: 1px solid var(--pc-line);
        background: var(--pc-soft);
      }
      .search input {
        flex: 1;
        min-width: 0;
        height: 28px;
        padding: 0 8px;
        border: 1px solid var(--pc-line);
        border-radius: 6px;
        background: var(--pc-bg);
        font-size: 12px;
      }
      .search input:focus {
        outline: 0;
        border-color: var(--pc-accent);
      }
      .search button {
        flex: none;
        height: 28px;
        padding: 0 8px;
        border: 1px solid var(--pc-accent);
        border-radius: 6px;
        background: var(--pc-tint);
        color: var(--pc-accent);
        font-size: 11.5px;
        font-weight: 500;
        white-space: nowrap;
      }
      .search button:hover:enabled {
        background: color-mix(in srgb, var(--pc-accent) 18%, var(--pc-bg));
      }
      .pop-error {
        padding: 5px 9px;
        border-bottom: 1px solid var(--pc-line);
        background: color-mix(in srgb, var(--pc-error) 8%, var(--pc-bg));
        color: var(--pc-error);
        font-size: 11.5px;
      }
      .list {
        max-height: 240px;
        overflow: auto;
        overscroll-behavior: contain;
        padding: 5px;
        display: grid;
        gap: 2px;
      }
      .group {
        padding: 6px 8px 2px;
        font-size: 10.5px;
        font-weight: 600;
        color: var(--pc-muted);
      }
      .item {
        width: 100%;
        border: 0;
        border-radius: 6px;
        background: transparent;
        padding: 6px 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        text-align: left;
      }
      .item:hover:enabled {
        background: var(--pc-soft);
      }
      .item[aria-selected='true'],
      .item[aria-selected='true']:hover:enabled {
        background: var(--pc-tint);
      }
      .item-main {
        min-width: 0;
        display: grid;
        gap: 1px;
      }
      .item-label {
        font-size: 12.5px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .item[aria-selected='true'] .item-label {
        color: var(--pc-accent);
        font-weight: 600;
      }
      .item-stack {
        font: 10.5px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
        color: var(--pc-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sample {
        flex: none;
        font-size: 12px;
        color: var(--pc-muted);
      }
      .empty {
        padding: 12px 8px;
        text-align: center;
        font-size: 12px;
        color: var(--pc-muted);
      }
      .foot {
        padding: 6px 9px;
        border-top: 1px solid var(--pc-line);
        background: var(--pc-soft);
        font-size: 11px;
        color: var(--pc-muted);
      }
      @media (pointer: coarse) {
        .trigger {
          height: auto;
          min-height: 44px;
        }
        .item {
          min-height: 42px;
        }
      }
    `
  ];

  constructor() {
    super();
    this.open = false;
    this.query = '';
    this.previewing = false;
    this.onDocPointer = (e) => {
      if (!this.open) return;
      const path = e.composedPath();
      const pop = this.renderRoot.querySelector('.popover');
      const trig = this.renderRoot.querySelector('.trigger');
      if (!path.includes(pop) && !path.includes(trig)) this.closePopover(true);
    };
    this.onDocKey = (e) => {
      if (this.open && e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        this.closePopover(true);
        this.renderRoot.querySelector('.trigger')?.focus();
      }
    };
    this.onReposition = () => {
      if (this.open) this.positionPopover();
    };
  }

  configChanged(previous, next) {
    if (previous.scope !== next.scope || next.disabled) {
      this.closePopover(true, previous);
    }
  }

  /** Close the font picker and release any hover preview before switching targets or resetting. */
  cancelDraft(owner = this.config) {
    this.closePopover(true, owner);
  }

  disconnectedCallback() {
    this.closePopover(true);
    super.disconnectedCallback();
  }

  releasePreview(owner = this.config) {
    if (!this.previewing) return;
    this.previewing = false;
    if (owner.onCancel) owner.onCancel();
    else owner.onPreview?.(owner.value);
  }

  positionPopover() {
    const trig = this.renderRoot.querySelector('.trigger');
    const pop = this.renderRoot.querySelector('.popover');
    if (!trig || !pop) return;
    const rect = trig.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 268), window.innerWidth - 16);
    pop.style.width = `${width}px`;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    pop.style.left = `${left}px`;
    const popH = pop.offsetHeight || 300;
    const below = window.innerHeight - rect.bottom - 8;
    const top = below >= popH || below >= rect.top ? rect.bottom + 5 : Math.max(8, rect.top - popH - 5);
    pop.style.top = `${top}px`;
  }

  async openPopover() {
    if (this.config.disabled || this.open) return;
    this.open = true;
    this.query = '';
    this.clearError();
    await this.updateComplete;
    const pop = this.renderRoot.querySelector('.popover');
    if (pop && !pop.matches(':popover-open')) {
      try {
        pop.showPopover();
      } catch {}
    }
    this.positionPopover();
    window.addEventListener('pointerdown', this.onDocPointer, true);
    window.addEventListener('keydown', this.onDocKey, true);
    window.addEventListener('resize', this.onReposition);
    window.addEventListener('scroll', this.onReposition, true);
    this.renderRoot.querySelector('.search input')?.focus();
  }

  closePopover(cancel = false, owner = this.config) {
    if (cancel) this.releasePreview(owner);
    else this.previewing = false;
    window.removeEventListener('pointerdown', this.onDocPointer, true);
    window.removeEventListener('keydown', this.onDocKey, true);
    window.removeEventListener('resize', this.onReposition);
    window.removeEventListener('scroll', this.onReposition, true);
    const pop = this.renderRoot?.querySelector('.popover');
    if (pop?.matches(':popover-open')) {
      try {
        pop.hidePopover();
      } catch {}
    }
    if (this.open) {
      this.open = false;
      this.clearError(owner);
    }
  }

  commitValue(raw) {
    const value = String(raw ?? '').trim();
    if (!value) {
      this.setError('请输入字体名称或 CSS 字体栈。');
      return false;
    }
    if (!this.validate(value)) return false;
    this.closePopover(false);
    if (value !== this.config.value) this.config.onChange?.(value);
    return true;
  }

  previewFamily(value) {
    if (this.config.disabled) return;
    this.previewing = true;
    this.config.onPreview?.(value);
  }

  render() {
    const { label = '字体', value = '', disabled, presets = fontFamilyPresets, onReset } = this.config;
    const current = String(value ?? '').trim();
    const display = primaryName(current, presets);
    const q = this.query.trim().toLowerCase();
    const allPresets = presets.flatMap((g) => g.items);
    const hasCustomCurrent = Boolean(current) && !allPresets.some((i) => i.value === current);

    const sections = [];
    if (hasCustomCurrent && (!q || current.toLowerCase().includes(q) || display.toLowerCase().includes(q))) {
      sections.push({
        group: '当前自定义字体',
        items: [{ label: display, value: current, sample: 'Aa 123' }]
      });
    }
    for (const grp of presets) {
      const matched = grp.items.filter(
        (i) => !q || i.label.toLowerCase().includes(q) || i.value.toLowerCase().includes(q)
      );
      if (matched.length) sections.push({ group: grp.group, items: matched });
    }

    return html`<div class="field">
      ${this.caption('字体族', onReset && (() => {
        this.closePopover(true);
        onReset();
      }))}
      <button
        id="input"
        type="button"
        class="trigger"
        title=${current || display}
        aria-label=${label}
        aria-haspopup="listbox"
        aria-expanded=${String(this.open)}
        ?disabled=${disabled}
        @click=${() => (this.open ? this.closePopover(true) : this.openPopover())}
      >
        <span class="glyph" style=${current ? `font-family:${current}` : nothing} aria-hidden="true">Aa</span>
        <span class="name" style=${current ? `font-family:${current}` : nothing}>${display}</span>
        <svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M4.5 6.5 8 10l3.5-3.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div class="popover" popover="manual" role="dialog" aria-label=${label + '选择'}>
        <div class="search">
          <input
            type="text"
            aria-label="搜索或输入字体栈"
            placeholder="搜索预设，或输入自定义字体栈…"
            .value=${live(this.query)}
            @input=${(e) => {
              this.query = e.target.value;
              this.clearError();
            }}
            @keydown=${(e) => {
              if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault();
                this.commitValue(this.query);
              }
            }}
          />
          <button type="button" @click=${() => this.commitValue(this.query)}>应用</button>
        </div>
        ${this.error ? html`<div class="pop-error" role="alert">${this.error}</div>` : nothing}
        <div
          class="list"
          role="listbox"
          aria-label=${label + '列表'}
          @mouseleave=${() => this.releasePreview()}
        >
          ${sections.length
            ? sections.map(
                (sec) => html`<div class="group">${sec.group}</div>
                  ${sec.items.map(
                    (item) => html`<button
                      type="button"
                      role="option"
                      class="item"
                      aria-selected=${String(item.value === current)}
                      @mouseenter=${() => this.previewFamily(item.value)}
                      @focus=${() => this.previewFamily(item.value)}
                      @click=${() => this.commitValue(item.value)}
                    >
                      <span class="item-main">
                        <span class="item-label" style=${`font-family:${item.value}`}>${item.label}</span>
                        <span class="item-stack">${item.value}</span>
                      </span>
                      <span class="sample" style=${`font-family:${item.value}`} aria-hidden="true">${item.sample}</span>
                    </button>`
                  )}`
              )
            : html`<div class="empty">无匹配预设，按回车或点「应用」使用自定义字体栈</div>`}
        </div>
        <div class="foot">悬停预览 · 点选确认 · Esc 撤回</div>
      </div>
      ${!this.open ? this.feedback() : nothing}
    </div>`;
  }
}

register('gpc-font-family', FontFamilyField);
