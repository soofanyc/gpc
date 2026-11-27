import { html } from 'lit';
import { register } from '../shared.js';
import { ColorLibraryPicker } from './library-picker.js';
import { categoricalPresets, sameColors } from './categorical-palettes.js';
import './palette-editor.js';
import './scale-strip.js';

/** Select one palette immediately. onChange receives {id, label, colors} with a detached color array. */
class ColorPalettePicker extends ColorLibraryPicker {
  static format = {
    noun:'调色板', field:'colors', prefix:'p', presets:categoricalPresets,
    initialValue:categoricalPresets[0].colors, copy:colors => [...colors], same:sameColors,
    strip:colors => html`<gpc-scale-strip .config=${{mode:'bands', colors}}></gpc-scale-strip>`
  };
  renderEditor(config, onClose) {
    return html`<gpc-color-palette-editor dialog-only .config=${config} @close=${onClose}></gpc-color-palette-editor>`;
  }
}
register('gpc-color-palette-picker', ColorPalettePicker);
