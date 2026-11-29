import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { PanelControl, register } from '../shared.js';
import '../inputs/font-family.js';
import '../inputs/number.js';
import '../inputs/choice.js';
import '../color/basic/color-input.js';

export const typographyFontWeights = {
  normal: '常规 (normal)',
  500: '中等 (500)',
  600: '半粗 (600)',
  bold: '粗体 (bold)',
  lighter: '细体 (lighter)',
  bolder: '更粗 (bolder)'
};

export const typographyFontStyles = {
  normal: '常规',
  italic: '斜体',
  oblique: '倾斜'
};

/** Reusable 3-row typography composite (fontFamily / fontSize + color / fontWeight + fontStyle). */
class Typography extends PanelControl {
  static styles = [
    PanelControl.styles,
    css`
      :host {
        container-type: inline-size;
      }
      .group {
        display: grid;
        gap: 10px;
        min-width: 0;
      }
      .row {
        display: grid;
        gap: 8px;
        align-items: end;
        min-width: 0;
      }
      .row.size-color {
        grid-template-columns: minmax(0, 108px) minmax(0, 1fr);
      }
      .row.weight-style {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .row.single {
        grid-template-columns: minmax(0, 1fr);
      }
      .cell {
        min-width: 0;
      }
      @container (max-width: 240px) {
        .row.size-color,
        .row.weight-style {
          grid-template-columns: minmax(0, 1fr);
          gap: 10px;
        }
      }
    `
  ];

  configChanged(old, next) {
    const switched = old.target !== next.target;
    if (switched || next.disabled || next.fontFamily?.disabled) this.cancelChildDrafts('gpc-font-family');
    if (switched || next.disabled || next.fontSize?.disabled) this.cancelChildDrafts('gpc-number');
    if (switched || next.disabled || next.color?.disabled) this.cancelChildDrafts('gpc-color');
  }

  /** Cancel drafts on all nested typography controls. */
  cancelDraft() {
    this.cancelChildDrafts('gpc-font-family, gpc-number, gpc-color');
  }

  mergeDisabled(field) {
    return field && this.config.disabled ? { ...field, disabled: true } : field;
  }

  render() {
    const { target, fontFamily, fontSize, color, fontWeight, fontStyle } = this.config;
    const fFamily = this.mergeDisabled(fontFamily);
    const fSize = this.mergeDisabled(fontSize);
    const fColor = this.mergeDisabled(color);
    const fWeight = this.mergeDisabled(fontWeight);
    const fStyle = this.mergeDisabled(fontStyle);
    if (!fFamily && !fSize && !fColor && !fWeight && !fStyle) return nothing;

    const hasSizeColor = Boolean(fSize || fColor);
    const hasWeightStyle = Boolean(fWeight || fStyle);
    const sizeColorSingle = Boolean(fSize) !== Boolean(fColor);
    const weightStyleSingle = Boolean(fWeight) !== Boolean(fStyle);

    return keyed(
      target,
      html`<div class="group" part="group">
        ${fFamily
          ? html`<div class="cell" data-part="fontFamily">
              <gpc-font-family .config=${{ label: '字体', ...fFamily }}></gpc-font-family>
            </div>`
          : nothing}
        ${hasSizeColor
          ? html`<div class=${'row size-color' + (sizeColorSingle ? ' single' : '')}>
              ${fSize
                ? html`<div class="cell" data-part="fontSize">
                    <gpc-number .config=${{ label: '字号', unit: 'px', min: 0, ...fSize }}></gpc-number>
                  </div>`
                : nothing}
              ${fColor
                ? html`<div class="cell" data-part="color">
                    <gpc-color .config=${{ label: '文字颜色', format: 'css', ...fColor }}></gpc-color>
                  </div>`
                : nothing}
            </div>`
          : nothing}
        ${hasWeightStyle
          ? html`<div class=${'row weight-style' + (weightStyleSingle ? ' single' : '')}>
              ${fWeight
                ? html`<div class="cell" data-part="fontWeight">
                    <gpc-select .config=${{ label: '字重', options: typographyFontWeights, ...fWeight }}></gpc-select>
                  </div>`
                : nothing}
              ${fStyle
                ? html`<div class="cell" data-part="fontStyle">
                    <gpc-segments .config=${{ label: '字形', options: typographyFontStyles, ...fStyle }}></gpc-segments>
                  </div>`
                : nothing}
            </div>`
          : nothing}
      </div>`
    );
  }
}

register('gpc-typography', Typography);
