import { css } from 'lit';

export const colorInputStyles = css`
  :host > .column { gap:4px; }
  .field {
    display:flex; align-items:center; min-width:0; min-height:30px; gap:6px;
    padding:3px 7px 3px 5px; border:1px solid var(--pc-field-border); border-radius:var(--pc-radius);
    background:var(--pc-field-bg);
    transition:background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  }
  .field.swatch-only { padding:3px; justify-content:center; }
  .field:hover:not(:has(input:disabled)) { background:var(--pc-field-hover); border-color:var(--pc-field-hover-border); }
  .field:focus-within { background:var(--pc-bg); border-color:var(--pc-accent); box-shadow:0 0 0 2px color-mix(in srgb, var(--pc-accent) 18%, transparent); }
  .field input,
  .field ::slotted([slot='value']) {
    flex:1 1 0; width:0; min-width:0; border:0; padding:2px 2px; background:transparent; box-shadow:none; outline:0;
    font-variant-numeric:tabular-nums;
  }
  .field input:hover:enabled,
  .field input:focus { background:transparent; border:0; }
  .field ::slotted([slot='end']) { flex:none; }
  .field button { display:grid; place-items:center; padding:0; border:0; background:none; flex:none; }
  .field button:hover:enabled { background:transparent; }
  .field .chip {
    width:18px; height:18px; border:0; border-radius:4px;
    box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent);
  }
  :host([palette-swatch]) .field { padding:0; border:0; background:transparent; }
  :host([palette-swatch]) .field button { width:100%; min-height:22px; border-radius:4px; transition:transform 120ms ease; }
  :host([palette-swatch]) .field button:hover:enabled { transform:scale(1.05); }
  :host([palette-swatch]) .field .chip { width:100%; height:22px; border:0; border-radius:4px;
    box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent); }
  .picker-actions { display:flex; justify-content:flex-end; gap:6px; padding-top:8px; border-top:1px solid var(--pc-divider); }
  .picker-actions button { min-height:28px; padding:3px 10px; font-size:12px; }
  .picker-actions .primary, .picker-actions .primary:hover:enabled {
    border-color:var(--pc-accent); background:var(--pc-accent); color:var(--pc-bg); font-weight:500;
  }
  @media(pointer:coarse) { :host([palette-swatch]) .field button { min-height:36px; } }
  .picker {
    position:fixed; inset:auto; margin:0; width:min(264px, calc(100vw - 12px)); max-height:calc(100dvh - 12px);
    overflow:auto; padding:10px; color:inherit; background:var(--pc-popup);
    border:1px solid var(--pc-line); border-radius:10px; box-shadow:var(--pc-shadow-floating);
  }
  .picker .column { gap:8px; }
  .picker h3 { margin:0; font-size:12px; font-weight:600; color:inherit; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .picker .heading { font-size:12px; color:inherit; padding-inline:2px; }
  .close { display:grid; place-items:center; width:24px; height:24px; padding:0; border:0; border-radius:6px;
    background:transparent; color:var(--pc-muted); }
  .close:hover:enabled { background:var(--pc-soft); color:inherit; }
  .close svg { width:14px; height:14px; stroke:currentColor; fill:none; stroke-width:1.7; stroke-linecap:round; }
  .plane {
    position:relative; display:block; width:100%; height:114px; padding:0; touch-action:none; cursor:crosshair;
    border:0; border-radius:7px; background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),var(--hue);
    box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 14%, transparent);
  }
  .plane:hover:enabled { background-color:var(--hue); }
  .marker { position:absolute; width:14px; height:14px; transform:translate(-50%, -50%); border-radius:50%;
    border:2px solid #fff; box-shadow:0 1px 4px #0007, 0 0 0 1px #0004; pointer-events:none; }
  .controls-row { display:flex; align-items:center; gap:9px; }
  .compare-split {
    flex:none; width:30px; height:30px; border-radius:7px; overflow:hidden; display:grid; grid-template-columns:1fr 1fr;
    box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 18%, transparent);
  }
  .compare-split .original, .compare-split .current { display:block; width:100%; height:100%; padding:0; border:0; border-radius:0; background:transparent; }
  .compare-split .original:hover:enabled { filter:brightness(1.06); }
  .compare-split i { display:block; width:100%; height:100%; }
  .tracks { flex:1; min-width:0; display:grid; gap:6px; }
  .track { position:relative; display:grid; align-items:center; min-height:14px; }
  .track::before { content:''; height:10px; border-radius:999px;
    box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 14%, transparent); }
  .hue-track::before { background:linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red); }
  .alpha-track::before { background:linear-gradient(to right,transparent,var(--ink-color)),repeating-conic-gradient(#c3cdc9 0 25%,#f5f7f6 0 50%) 0 0/8px 8px; }
  .track input { appearance:none; position:absolute; inset:0; width:100%; height:100%; margin:0; background:transparent; cursor:pointer; }
  .track input::-webkit-slider-thumb { appearance:none; width:14px; height:14px; background:var(--thumb); border:2px solid #fff; border-radius:50%; box-shadow:0 1px 3px #0007, 0 0 0 1px #0004; }
  .track input::-moz-range-thumb { width:14px; height:14px; background:var(--thumb); border:2px solid #fff; border-radius:50%; box-shadow:0 1px 3px #0007, 0 0 0 1px #0004; }
  .numbers { display:flex; gap:6px; align-items:center; }
  .numbers .raw { flex:1; min-width:0; min-height:28px; padding:3px 7px; }
  .percent { position:relative; flex:0 0 64px; }
  .percent input { width:100%; min-height:28px; padding:3px 20px 3px 7px; appearance:textfield; font-variant-numeric:tabular-nums; }
  .percent span { position:absolute; right:7px; top:50%; transform:translateY(-50%); font-size:12px; color:var(--pc-muted); pointer-events:none; }
  .percent input::-webkit-inner-spin-button { appearance:none; }
  .palette { display:grid; gap:6px; border-top:1px solid var(--pc-divider); padding-top:8px; }
  .source-tabs {
    display:grid; grid-auto-flow:column; grid-auto-columns:1fr; gap:2px; padding:2px;
    border:0; border-radius:var(--pc-radius); background:var(--pc-soft);
  }
  .source-tab {
    border:0; border-radius:4px; padding:3px 4px; font-size:12px; line-height:1.2;
    background:transparent; color:var(--pc-muted);
  }
  .source-tab:hover:enabled { color:inherit; background:transparent; }
  .source-tab[aria-selected=true] {
    background:var(--pc-bg); color:inherit; font-weight:500;
    box-shadow:0 1px 2px color-mix(in srgb, currentColor 12%, transparent);
  }
  .choices { display:grid; grid-template-columns:repeat(8, minmax(0, 1fr)); gap:5px; }
  .picker button.quick { display:block; width:100%; height:21px; padding:0; border:0; border-radius:4px; background:transparent; transition:transform 120ms ease; }
  .picker button.quick:hover:enabled { transform:scale(1.07); background:transparent; }
  .picker button.quick[aria-pressed=true] {
    box-shadow:0 0 0 2px var(--pc-bg), 0 0 0 3.5px var(--pc-accent);
  }
  .quick .chip { display:block; width:100%; height:100%; border:0; border-radius:4px;
    box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent); }
  .palette small { color:var(--pc-muted); font-size:12px; }
  @media(pointer:coarse) {
    .track { min-height:28px; }
    .picker button.quick { height:32px; }
    .picker .close { width:36px; height:36px; }
  }
`;
