import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../shared.js';
import '../inputs/choice.js';
import '../inputs/number.js';
import '../inputs/text.js';

const scaleModes = {
  auto: '原始大小',
  cover: '填满（cover）',
  contain: '完整显示（contain）',
  custom: '自定义'
};
const repeats = { 'no-repeat': '不重复', 'repeat-x': '横向', 'repeat-y': '纵向', repeat: '双向' };
const dimensionUnits = { auto: '自动', px: 'px', '%': '%' };
const anchorNames = ['左上', '顶部居中', '右上', '左侧居中', '居中', '右侧居中', '左下', '底部居中', '右下'];
const dimension = /^(?:auto|(?:\d+(?:\.\d+)?|\.\d+)(?:px|%))$/i;

function dimensions(value) {
  const pieces = value.trim().split(/\s+/);
  return pieces.length <= 2 && pieces.every((piece) => dimension.test(piece))
    ? [pieces[0], pieces[1] ?? 'auto']
    : null;
}
function inputDimension(text, unit) {
  const value = text.trim().toLowerCase();
  if (dimension.test(value)) return value;
  return value && dimension.test(value + unit) ? value + unit : null;
}
function positionPair(value) {
  const parts = value.trim().toLowerCase().split(/\s+/);
  if (parts.length > 2) return null;
  let [x, y = 'center'] = parts;
  if (/^(top|bottom)$/.test(x) || /^(left|right)$/.test(y)) [x, y] = [y, x];
  const percent = (v, start, end) => {
    if (v === start) return 0;
    if (v === 'center') return 50;
    if (v === end) return 100;
    return /^[-+]?(?:\d+(?:\.\d+)?|\.\d+)%$/.test(v) ? parseFloat(v) : NaN;
  };
  const pair = [percent(x, 'left', 'right'), percent(y, 'top', 'bottom')];
  return pair.every(Number.isFinite) ? pair : null;
}

/**
 * Edit one CSS background layer. config.value is {size, position, repeat}, all CSS strings.
 * onChange(next, field) identifies the edited property. onPreview(next, field) may draw a
 * transient value while typing. A new scope selects another layer.
 */
class BackgroundSettings extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      .setting {
        min-width: 0;
        display: grid;
        grid-template-columns: 48px minmax(0, 1fr);
        gap: 8px;
        align-items: start;
      }
      .caption {
        padding-top: 7px;
        font-size: 0.9em;
        color: var(--pc-muted);
      }
      .inner {
        display: grid;
        min-width: 0;
        gap: 6px;
      }
      .position {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .anchors {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        padding: 3px;
        gap: 2px;
        border: 1px solid var(--pc-line);
        border-radius: 5px;
        background: var(--pc-soft);
      }
      .anchors button {
        display: grid;
        place-items: center;
        padding: 0;
        width: 16px;
        height: 16px;
        border: none;
        border-radius: 3px;
        background: none;
      }
      .anchors button::after {
        content: '';
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: var(--pc-muted);
      }
      .anchors button[aria-pressed='true'] {
        background: var(--pc-accent);
      }
      .anchors button[aria-pressed='true']::after {
        background: var(--pc-bg);
      }
      .axes {
        display: grid;
        gap: 3px;
        flex: 1;
        min-width: 0;
      }
      .axis {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        gap: 4px;
      }
      .axis > span {
        color: var(--pc-muted);
        font-size: 0.85em;
      }
      .dimension {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 64px;
        align-items: start;
        gap: 5px;
      }
      .dimension > gpc-select:only-child {
        grid-column: 1 / -1;
      }
      @media (pointer: coarse) {
        .anchors button {
          min-height: 24px;
          width: 24px;
        }
      }
    `
  ];
  lastSize = 'auto';
  customAuto = false;
  pendingUnits = {};

  willUpdate(changes) {
    if (!changes.has('config')) return;
    const previous = changes.get('config');
    const size = this.config.value?.size;
    if (!previous || previous.scope !== this.config.scope) {
      this.lastSize = 'auto';
      this.customAuto = false;
      this.pendingUnits = {};
    } else if (size !== previous.value?.size) {
      this.pendingUnits = {};
    }
    if (size && !Object.hasOwn(scaleModes, size)) this.lastSize = size;
  }
  selectScale(mode) {
    this.customAuto = mode === 'custom';
    this.pendingUnits = {};
    this.requestUpdate();
    this.set('size', this.customAuto ? this.lastSize : mode);
  }
  set(field, value) {
    if (!this.config.disabled && value !== this.config.value?.[field])
      this.config.onChange?.({ ...this.config.value, [field]: value }, field);
  }
  preview(field, value) {
    if (!this.config.disabled) this.config.onPreview?.({ ...this.config.value, [field]: value }, field);
  }
  raw(field, label, current) {
    return html`<gpc-text
      compact
      .config=${{
        label,
        value: current,
        disabled: this.config.disabled,
        validate: (value) => value && !value.includes(',') && CSS.supports('background-' + field, value)
          ? '' : '请输入有效的单层背景 CSS 值。',
        onChange: (value) => this.set(field, value)
      }}
    ></gpc-text>`;
  }
  sizes(size) {
    const pair = dimensions(size);
    if (!pair) return html`<div class="setting"><span class="caption">宽高</span>${this.raw('size', '自定义缩放', size)}</div>`;
    const nextSize = (axis, value) => {
      if (!value || value === pair[axis]) return size;
      const next = pair.with(axis, value);
      return next.every(v => v === 'auto') ? 'auto' : next.join(' ');
    };
    return pair.map((value, axis) => {
      const label = axis ? '高度' : '宽度';
      const unit = value === 'auto' ? (this.pendingUnits[axis] ?? 'auto') : value.endsWith('%') ? '%' : 'px';
      const number = value === 'auto' ? '' : value.slice(0, -unit.length);
      const commit = next => {
        delete this.pendingUnits[axis];
        this.customAuto = true;
        this.lastSize = nextSize(axis, next);
        this.set('size', this.lastSize);
        this.requestUpdate();
      };
      const selectUnit = next => {
        if (next === 'auto' || value !== 'auto') {
          commit(next === 'auto' ? 'auto' : number + next);
        } else {
          // Choosing a unit for an automatic axis does not change CSS until a number is entered.
          this.pendingUnits[axis] = next;
          this.requestUpdate();
          this.updateComplete.then(() => this.renderRoot.querySelector(`[data-axis="${axis}"] gpc-text`)?.input?.focus());
        }
      };
      return html`<div class="setting">
        <span class="caption">${label}</span>
        <div class="dimension" data-axis=${axis}>
          ${unit === 'auto' ? nothing : html`<gpc-text compact .config=${{
            label: '图片' + label, value: number, placeholder: '数值', disabled: this.config.disabled,
            validate: text => inputDimension(text, unit) ? '' : '宽高可以用像素、百分比或 auto。',
            onPreview: text => this.preview('size', nextSize(axis, inputDimension(text, unit))),
            onChange: text => commit(inputDimension(text, unit))
          }} @keydown=${event => {
            if (event.key !== 'Escape' || value !== 'auto') return;
            delete this.pendingUnits[axis];
            this.requestUpdate();
            const select = event.currentTarget.parentElement.querySelector('gpc-select');
            select.renderRoot.querySelector('select')?.focus();
          }}></gpc-text>`}
          <gpc-select compact .config=${{
            label: '图片' + label + '单位', value: unit, options: dimensionUnits,
            disabled: this.config.disabled, onChange: selectUnit
          }}></gpc-select>
        </div>
      </div>`;
    });
  }
  positions(position) {
    const pair = positionPair(position);
    const moved = (axis, value) => pair.map((n, i) => (i === axis ? value : n) + '%').join(' ');
    return html`<div class="position">
      <div class="anchors" role="group" aria-label="图片位置">
        ${anchorNames.map((name, i) => {
          const x = (i % 3) * 50,
            y = Math.floor(i / 3) * 50;
          return html`<button
            type="button"
            aria-label=${name}
            title=${name}
            ?disabled=${this.config.disabled}
            aria-pressed=${String(pair?.[0] === x && pair?.[1] === y)}
            @click=${() => this.set('position', x + '% ' + y + '%')}
          ></button>`;
        })}
      </div>
      ${pair
        ? html`<div class="axes">
            ${pair.map(
              (value, i) =>
                html`<div class="axis">
                  <span>${i ? 'Y' : 'X'}</span
                  ><gpc-number
                    compact
                    .config=${{
                      label: i ? '位置 Y' : '位置 X',
                      value,
                      unit: '%',
                      disabled: this.config.disabled,
                      validate: (next) => (Number.isFinite(next) ? '' : '请输入位置百分比。'),
                      onPreview: (next) =>
                        this.preview(
                          'position',
                          Number.isFinite(next) && next !== value ? moved(i, next) : position
                        ),
                      onChange: (next) => this.set('position', moved(i, next))
                    }}
                  ></gpc-number>
                </div>`
            )}
          </div>`
        : this.raw('position', '自定义位置', position)}
    </div>`;
  }
  render() {
    const { size = 'auto', position = '0% 0%', repeat = 'repeat' } = this.config.value ?? {};
    const mode = size === 'auto' && this.customAuto ? 'custom' : Object.hasOwn(scaleModes, size) ? size : 'custom';
    return keyed(
      this.config.scope,
      html`<div class="column">
        ${this.heading(false)}
        <div class="setting">
          <span class="caption">缩放</span>
          <div class="inner">
            <gpc-select
              compact
              .config=${{
                label: '缩放',
                value: mode,
                options: scaleModes,
                disabled: this.config.disabled,
                onChange: (mode) => this.selectScale(mode)
              }}
            ></gpc-select>
          </div>
        </div>
        ${mode === 'custom' ? this.sizes(size) : nothing}
        <div class="setting"><span class="caption">位置</span>${this.positions(position)}</div>
        ${mode === 'cover' ? nothing : html`<div class="setting">
          <span class="caption">平铺</span>
          <div class="inner">
            <gpc-segments
              compact
              .config=${{
                label: '平铺',
                value: repeat,
                options: repeats,
                disabled: this.config.disabled,
                onChange: (value) => this.set('repeat', value)
              }}
            ></gpc-segments>
            ${Object.hasOwn(repeats, repeat) ? nothing : this.raw('repeat', '自定义平铺', repeat)}
          </div>
        </div>`}
      </div>`
    );
  }
}

register('gpc-background-image-settings', BackgroundSettings);
