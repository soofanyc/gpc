import { css, html, nothing } from 'lit';
import { register } from '../shared.js';
import '../inputs/search.js';
import { ThumbnailGallery } from './thumbnail-gallery.js';

const formats = { svg: 'SVG', webp: 'WebP', png: 'PNG', jpeg: 'JPG / JPEG', gif: 'GIF', avif: 'AVIF' };
const mimeTypes = {
  'image/svg+xml': 'svg',
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/gif': 'gif',
  'image/avif': 'avif'
};

function extension(path = '') {
  const ext = path
    .split(/[?#]/)[0]
    .match(/\.([a-z0-9]+)$/i)?.[1]
    .toLowerCase();
  return ext === 'jpg' ? 'jpeg' : ext || '';
}
function formatOf(item) {
  if (!item) return '';
  const mime = item.type || item.src?.match(/^data:([^;,]+)/i)?.[1] || '';
  const mediaType = mime.toLowerCase().split(';')[0];
  if (Object.hasOwn(mimeTypes, mediaType)) return mimeTypes[mediaType];
  const known = /^(svg|webp|png|jpeg|gif|avif|bmp|tiff?|ico|apng|jxl)$/;
  return (
    [item.path, item.src, item.label].map((path) => extension(path || '')).find((ext) => known.test(ext)) || ''
  );
}

/**
 * Choose an image asset ({id, label, src, path?, type?, width?, height?}). config.value
 * is the current asset or null. onChange(asset) and optional onUpload(file, dimensions) run on Apply.
 * onRemove() clears an existing reference. File storage and stable URLs belong to the host.
 * With dialogOnly, the host calls open() and may provide onClose() and a slot named options.
 * Set filterOnOpen to false to start with all formats. itemsStatus describes a loading list.
 * onApplyCurrent() lets the host apply its options when the current image stays selected.
 */
class ImagePicker extends ThumbnailGallery {
  static properties = {
    filter: { state: true },
    search: { state: true },
    candidate: { state: true },
    error: { state: true },
    loading: { state: true },
    applying: { state: true }
  };
  static styles = [
    ThumbnailGallery.styles,
    css`
      :host {
        --columns: 3;
      }
      .tools {
        display: flex;
        flex: none;
        align-items: center;
        gap: 6px;
        padding: 12px 18px 0;
        flex-wrap: wrap;
      }
      .tools gpc-search {
        flex: 1 1 130px;
      }
      .tools select {
        max-width: 100%;
      }
      .summary {
        flex: 1;
        min-width: 0;
        display: grid;
        gap: 1px;
      }
      .summary small,
      .empty-list {
        color: var(--pc-muted);
      }
      .pending-thumb {
        width: 40px;
        height: 32px;
        border-radius: 4px;
        flex: none;
      }
      .error {
        margin: 0 18px 8px;
      }
      @media (max-width: 560px) {
        .tools {
          padding: 10px 10px 0;
        }
      }
      @media (max-width: 420px) {
        .tools gpc-search {
          flex-basis: 100%;
        }
      }
    `
  ];
  drafts = new Map();
  revision = 0;

  get current() {
    return this.config.value;
  }
  get selectedId() {
    return this.candidate?.id;
  }
  get title() {
    return this.config.title ?? '选择图片资源';
  }
  get action() {
    return this.current ? '更换' : '选择';
  }
  get count() {
    return this.visibleItems().length + ' / ' + this.items.length + ' 张图片';
  }
  get canApply() {
    return !this.applying && !this.loading && this.visibleItems().some(item => item.id === this.selectedId);
  }
  get items() {
    const items = [...(this.config.items ?? [])];
    if (this.current && !items.some((item) => item.id === this.current.id)) items.unshift(this.current);
    return items.concat([...this.drafts.values()].map((draft) => draft.item));
  }
  open() {
    if (this.opened || this.config.disabled) return;
    this.search = '';
    this.filter = this.config.filterOnOpen === false ? '' : formatOf(this.current);
    this.candidate = this.current;
    this.error = '';
    this.notifyClose = this.config.onClose;
    return super.open();
  }
  close() {
    const onClose = this.notifyClose;
    this.notifyClose = null;
    super.close();
    this.revision++;
    for (const { item } of this.drafts.values()) URL.revokeObjectURL(item.src);
    this.drafts.clear();
    this.candidate = null;
    this.applying = false;
    this.loading = false;
    if (onClose) onClose();
  }
  dismiss() {
    if (!this.applying) this.close();
  }
  updated(changes) {
    super.updated(changes);
    if (this.opened && changes.has('config') && this.candidate) {
      this.candidate = this.items.find((item) => item.id === this.candidate.id) ?? null;
    }
    const select = this.renderRoot.querySelector('select');
    if (this.opened && select && select.value !== this.filter) select.value = this.filter;
  }
  visibleItems() {
    const term = this.search.trim().toLowerCase();
    return this.items.filter(
      (item) =>
        (!this.filter || formatOf(item) === this.filter) &&
        (!term || (item.label + ' ' + (item.path || '')).toLowerCase().includes(term))
    );
  }
  choose(item) {
    if (!this.applying) {
      this.candidate = item;
      this.error = '';
    }
  }
  changeFilter(field, value) {
    this[field] = value;
    if (field === 'filter' && value && formatOf(this.candidate) !== value) this.candidate = null;
  }
  async readFile(file) {
    if (!file) return;
    const revision = ++this.revision;
    this.loading = false;
    this.error = '';
    const format = formatOf({ path: file.name, type: file.type });
    if (!Object.hasOwn(formats, format) || (file.type && !Object.hasOwn(mimeTypes, file.type))) {
      this.error = '请选择 SVG、WebP、PNG、JPEG、GIF 或 AVIF 图片。';
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      this.error = '请选择不超过 8 MiB 的图片。';
      return;
    }
    this.loading = true;
    const url = URL.createObjectURL(file);
    const image = new Image();
    try {
      image.src = url;
      await image.decode();
      if (revision !== this.revision) return;
      const item = {
        id: url,
        src: url,
        path: file.name,
        label: file.name,
        type: file.type,
        width: image.naturalWidth,
        height: image.naturalHeight
      };
      this.drafts.set(url, { item, file });
      this.filter = format;
      this.search = '';
      this.choose(item);
    } catch {
      if (revision === this.revision) this.error = '图片无法解码，请重新选择文件。';
    } finally {
      if (!this.drafts.has(url)) URL.revokeObjectURL(url);
      if (revision === this.revision) this.loading = false;
    }
  }
  async apply() {
    if (!this.canApply) return;
    const revision = this.revision;
    this.applying = true;
    this.error = '';
    try {
      const draft = this.drafts.get(this.candidate.id);
      if (draft) await this.config.onUpload(draft.file, { width: draft.item.width, height: draft.item.height });
      else if (this.candidate.id !== this.current?.id) await this.config.onChange?.(this.candidate);
      else await this.config.onApplyCurrent?.();
      if (revision === this.revision) this.close();
    } catch (error) {
      if (revision === this.revision) this.error = error?.message || '图片未能应用，请重试。';
    } finally {
      if (revision === this.revision) this.applying = false;
    }
  }
  toolbar() {
    const options = new Map(Object.entries(formats));
    for (const item of this.items) {
      const ext = formatOf(item);
      if (ext && !options.has(ext)) options.set(ext, ext.toUpperCase());
    }
    return html`<div class="tools">
      <gpc-search compact data-initial-focus .config=${{
        label:'搜索图片', placeholder:'搜索名称或路径', value:this.search, disabled:this.applying,
        onChange:value => this.changeFilter('search', value)
      }}></gpc-search>
      <select
        aria-label="文件格式"
        ?disabled=${this.applying}
        @change=${(e) => this.changeFilter('filter', e.target.value)}
      >
        <option value="" ?selected=${!this.filter}>全部格式</option>
        ${[...options].map(
          ([value, label]) => html`<option value=${value} ?selected=${value === this.filter}>${label}</option>`
        )}
      </select>
      ${this.config.onUpload
        ? html`<button
              type="button"
              ?disabled=${this.applying}
              @click=${() => this.renderRoot.querySelector('[type=file]').click()}
            >
              上传图片
            </button>
            <input
              type="file"
              hidden
              aria-label="上传图片文件"
              accept=".svg,.webp,.png,.jpg,.jpeg,.gif,.avif"
              @change=${(e) => {
                const file = e.target.files[0];
                e.target.value = '';
                this.readFile(file);
              }}
            />`
        : nothing}
    </div>`;
  }
  body() {
    const items = this.visibleItems();
    const status = this.config.itemsStatus;
    return html`${status ? html`<p class="empty-list" role="status">${status}</p>` : nothing}
      ${items.length ? this.tiles(items) : !status ? html`<p class="empty-list">没有符合条件的图片。</p>` : nothing}`;
  }
  footer() {
    const item = this.candidate;
    const detail = item && [item.path !== item.label ? item.path : '', item.width && item.height ? item.width + ' × ' + item.height : '']
      .filter(Boolean).join(' · ');
    return html`<slot name="options"></slot>${this.error ? html`<p class="error" role="alert">${this.error}</p>` : nothing}
      <footer>
        ${item
          ? html`<span class="thumb pending-thumb" aria-hidden="true">${this.preview(item)}</span>`
          : nothing}
        <div class="summary" aria-live="polite">
          <span class="name">${this.loading ? '正在读取图片…' : item?.label || '请选择图片'}</span> ${detail ? html`<small class="detail" title=${detail}>${detail}</small>` : nothing}
        </div>
        <button type="button" ?disabled=${this.applying} @click=${this.close}>取消</button>
        <button
          type="button"
          class="primary"
          ?disabled=${!this.canApply}
          @click=${this.apply}
        >
          应用
        </button>
      </footer>`;
  }
}

register('gpc-image-picker', ImagePicker);
