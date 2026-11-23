import { CodeEditor } from '@glacier/content-view/code-editor';
import styles from './editor.css';

// Keep one record per line when it fits. Nested and long records use indented JSON.
function documentText(value, depth = 0) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const array = Array.isArray(value);
  const entries = Object.entries(value);
  const [open, close] = array ? ['[', ']'] : ['{', '}'];
  if (!entries.length) return open + close;
  const parts = entries.map(([key, item]) =>
    (array ? '' : JSON.stringify(key) + ': ') + documentText(item, depth + 1));
  const line = open + parts.join(', ') + close;
  if (line.length <= 90 && entries.every(([, item]) => item === null || typeof item !== 'object')) return line;
  const indent = '  '.repeat(depth);
  return open + '\n' + indent + '  ' + parts.join(',\n' + indent + '  ') + '\n' + indent + close;
}

function syntaxError(raw, error) {
  const position = error.message.match(/position (\d+)/i)?.[1];
  const offset = position ?? (/end of JSON/i.test(error.message) ? raw.length : undefined);
  if (offset === undefined) return 'JSON 语法错误。' + error.message;
  const lines = raw.slice(0, Number(offset)).split('\n');
  return 'JSON 语法错误。第 ' + lines.length + ' 行，第 ' + (lines.at(-1).length + 1) + ' 列。' + error.message;
}

/** Native JSON field. Assign config before mounting. See docs/json-editor.md for the host callbacks. */
class JsonEditor extends HTMLElement {
  #options;
  #original = '';
  #draft = '';
  #generation = 0;
  #ready = false;
  #error = '';
  #ui;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = styles;
    root.innerHTML = `
      <div class="document">
        <div class="bar"><code data-id="path"></code><span data-id="mode"></span></div>
        <div class="code" data-id="code"></div>
        <p class="error" data-id="error" id="json-error" role="alert" hidden></p>
        <div class="context" data-id="context" hidden><span data-id="label"></span><div data-id="items"></div></div>
      </div>
      <div class="footer"><span class="status" data-id="status" role="status"></span>
        <div class="actions"><button type="button" data-id="cancel"></button><button type="button" data-id="apply"></button></div>
      </div>`;
    root.prepend(style);
    this.#ui = Object.fromEntries(Array.from(root.querySelectorAll('[data-id]'), el => [el.dataset.id, el]));
    this.#ui.code.addEventListener('fk-code-editor.change', event => {
      this.#draft = event.detail.docText;
      this.#error = '';
      this.#feedback();
    });
    this.#ui.cancel.onclick = () => this.#options?.onCancel?.();
    this.#ui.apply.onclick = () => this.#apply();
    root.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        event.stopPropagation();
      } else if (event.key === 'Escape' && !event.isComposing && this.#options?.onCancel) {
        event.preventDefault();
        event.stopPropagation();
        // Outside Find, Escape cancels the draft even when document text is selected.
        const closeFind = this.#ui.code.querySelector('.cm-search button[name="close"]');
        if (closeFind) {
          closeFind.click();
          CodeEditor.focus(this.#ui.code);
        } else {
          this.#options.onCancel();
        }
      }
    }, { capture: true });
  }

  /** Current host options. A new path, value or read-only mode starts a new draft. */
  get config() { return this.#options; }
  set config(options) {
    const original = documentText(options.value);
    const previous = this.#options;
    const reset = !previous || previous.path !== options.path || !!previous.readOnly !== !!options.readOnly
      || this.#original !== original;
    this.#options = options;
    if (reset) {
      this.#original = this.#draft = original;
      this.#error = '';
    }
    const ui = this.#ui;
    ui.path.textContent = options.path;
    ui.mode.textContent = options.readOnly ? '只读' : '可编辑';
    ui.cancel.textContent = options.cancelLabel ?? (options.readOnly ? '返回' : '取消');
    ui.apply.textContent = options.applyLabel ?? '应用 JSON';
    ui.apply.hidden = !!options.readOnly;
    ui.label.textContent = options.context?.label ?? '';
    const items = options.context?.items ?? [];
    ui.context.hidden = !items.length;
    ui.items.replaceChildren(...items.map(text => {
      const item = document.createElement('span');
      item.textContent = text;
      return item;
    }));
    if (reset && this.isConnected) void this.#mount();
    this.#feedback();
  }

  /** True while an editable draft differs from the accepted text, including invalid JSON. */
  get dirty() { return !this.#options?.readOnly && this.#draft !== this.#original; }

  connectedCallback() { if (this.#options) void this.#mount(); }
  disconnectedCallback() {
    ++this.#generation;
    this.#ready = false;
    CodeEditor.destroy(this.#ui.code);
  }

  async #mount() {
    const generation = ++this.#generation;
    const code = this.#ui.code;
    this.#ready = false;
    CodeEditor.destroy(code);
    try {
      await CodeEditor.mount(code, { language: 'json', docText: this.#draft, readOnly: !!this.#options.readOnly });
      if (generation !== this.#generation) return;
      const content = code.querySelector('.cm-content');
      content.setAttribute('aria-label', 'JSON 编辑区');
      content.setAttribute('aria-readonly', String(!!this.#options.readOnly));
      // A non-editable CodeMirror needs a focus target for Select All and Copy to stay in the document.
      if (this.#options.readOnly) content.tabIndex = 0;
      this.#ready = true;
      CodeEditor.focus(code);
    } catch (error) {
      if (generation !== this.#generation) return;
      this.#error = '无法打开 JSON 编辑器。' + error.message;
    }
    this.#feedback();
  }

  #apply() {
    if (!this.#ready || !this.dirty || !this.#options.onApply) return;
    let value;
    try { value = JSON.parse(this.#draft); }
    catch (error) {
      this.#error = syntaxError(this.#draft, error);
      this.#feedback();
      return;
    }
    const generation = this.#generation;
    try {
      const error = this.#options.onApply(value);
      if (generation !== this.#generation) return;
      if (error) this.#error = error;
      else { this.#original = this.#draft; this.#error = ''; }
    } catch (error) { this.#error = error.message; }
    this.#feedback();
  }

  #feedback() {
    const ui = this.#ui, options = this.#options;
    if (!options) return;
    ui.error.textContent = this.#error;
    ui.error.hidden = !this.#error;
    const content = ui.code.querySelector('.cm-content');
    if (content) {
      content.setAttribute('aria-invalid', String(!!this.#error));
      if (this.#error) content.setAttribute('aria-describedby', 'json-error');
      else content.removeAttribute('aria-describedby');
    }
    ui.status.dataset.state = this.#error ? 'error' : this.dirty ? 'draft' : 'clean';
    ui.status.textContent = this.#error ? '请检查错误' : !this.#ready ? '正在打开…' : options.readOnly ? '只读，可复制'
      : this.dirty ? '有未应用的修改' : (options.cleanLabel ?? '与原值一致');
    ui.apply.disabled = !this.#ready || !this.dirty || !options.onApply;
  }
}

if (!customElements.get('gpc-json-editor')) customElements.define('gpc-json-editor', JsonEditor);
