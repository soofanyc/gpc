import { html } from 'lit';
import { register } from '../../shared.js';
import { ColorLibraryPicker } from '../shared/library-picker.js';
import { rampStrip } from '../basic/scale-strip.js';
import { copyStops, sameStops } from '../shared/stops.js';
import './ramp-editor.js';

/** Select or manage named continuous ramps. A selection contains its own copy of the stops. */
class ColorRampPicker extends ColorLibraryPicker {
  static format = {
    noun:'色带', field:'stops', prefix:'r', copy:copyStops, same:sameStops, strip:rampStrip,
    initialValue:[{offset:0, color:'#f1f3f2'}, {offset:1, color:'#36443e'}]
  };
  get allowOpacity() { return this.config.allowOpacity !== false; }
  renderEditor(config, onClose) {
    return html`<gpc-color-ramp-editor dialog-only .config=${{...config,allowOpacity:this.allowOpacity}}
      @close=${onClose}></gpc-color-ramp-editor>`;
  }
}
register('gpc-color-ramp-picker', ColorRampPicker);
