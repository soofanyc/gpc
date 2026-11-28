import { css } from 'lit';

export const colorInputStyles = css`
  .field { display:flex; align-items:center; min-width:0; gap:5px; padding:3px; border:1px solid var(--pc-line); border-radius:6px; background:var(--pc-bg); }
  .field:focus-within { border-color:var(--pc-accent); }
  .field input { width:100%; border:0; padding:2px 3px; background:transparent; }
  .field button { display:grid; place-items:center; padding:0; border:0; background:none; }
  :host([palette-swatch]) .field { padding:0; border:0; background:transparent; }
  :host([palette-swatch]) .field button { width:100%; min-height:32px; border-radius:5px; }
  :host([palette-swatch]) .field .chip { width:100%; height:28px; border:0; border-radius:5px; }
  .picker-actions { display:flex; justify-content:flex-end; gap:7px; }
  @media(pointer:coarse) { :host([palette-swatch]) .field button { min-height:44px; } }
  .picker {
    position:fixed; inset:auto; margin:0; width:min(294px, calc(100vw - 12px)); max-height:calc(100dvh - 12px);
    overflow:auto; padding:13px; color:inherit; background:linear-gradient(var(--pc-bg), var(--pc-bg)), Canvas;
    border:1px solid var(--pc-line); border-radius:10px; box-shadow:0 8px 30px #101c232b;
  }
  .picker .column { gap:10px; }
  .picker h3 { margin:0; font-size:1.04em; color:inherit; }
  .picker .heading { font-size:1em; color:inherit; }
  .close { width:26px; height:26px; line-height:1; font-size:20px; }
  .picker :is(.close,.original,.quick) { padding:0; background-color:transparent; border-color:transparent; }
  .plane {
    position:relative; display:block; width:100%; height:108px; padding:0; touch-action:none; cursor:crosshair;
    border:0; border-radius:6px; background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),var(--hue);
  }
  .plane:hover:enabled { background-color:var(--hue); }
  .marker { position:absolute; width:13px; height:13px; transform:translate(-50%, -50%); border-radius:50%; border:2px solid white; box-shadow:0 0 0 1px #000a; pointer-events:none; }
  .tracks { display:grid; gap:2px; }
  .track { position:relative; display:grid; align-items:center; min-height:20px; }
  .track::before { content:''; height:8px; border-radius:9px; }
  .hue-track::before { background:linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red); }
  .alpha-track::before { background:linear-gradient(to right,transparent,var(--ink-color)),repeating-conic-gradient(#c3cdc9 0 25%,#f5f7f6 0 50%) 0 0/8px 8px; }
  .track input { appearance:none; position:absolute; inset:0; width:100%; height:100%; margin:0; background:transparent; cursor:pointer; }
  .track input::-webkit-slider-thumb { appearance:none; width:13px; height:17px; background:var(--thumb); border:2px solid white; border-radius:5px; box-shadow:0 0 0 1px #0009; }
  .track input::-moz-range-thumb { width:10px; height:14px; background:var(--thumb); border:2px solid white; border-radius:5px; box-shadow:0 0 0 1px #0009; }
  .numbers { display:flex; gap:8px; }
  .numbers label { display:grid; gap:4px; min-width:0; flex:1; }
  .numbers label:last-child:not(:first-child) { flex:0 0 80px; }
  .numbers small,.palette small { color:var(--pc-muted); }
  .numbers input { width:100%; min-height:30px; }
  .percent { position:relative; }
  .percent span { position:absolute; right:8px; top:50%; transform:translateY(-50%); color:var(--pc-muted); pointer-events:none; }
  .percent input { appearance:textfield; padding-right:22px; }
  .percent input::-webkit-inner-spin-button { appearance:none; }
  .compare { display:flex; gap:12px; align-items:center; }
  .compare .original,.current { display:inline-flex; gap:6px; align-items:center; font-size:.92em; }
  .compare .chip { width:20px; height:20px; }
  .compare .restore-icon { color:var(--pc-muted); }
  .palette { display:grid; gap:5px; border-top:1px solid var(--pc-line); padding-top:8px; }
  .palette select { width:max-content; font-size:.92em; padding:3px 4px; }
  .choices { display:flex; flex-wrap:wrap; gap:1px; }
  .picker button.quick { display:grid; width:29px; height:29px; place-items:center; border:1px solid transparent; border-radius:6px; }
  .picker button.quick[aria-pressed=true] { border-color:var(--pc-accent); }
  .quick .chip { position:relative; display:block; width:21px; height:21px; border-radius:4px; }
  .tick { position:absolute; inset:0; display:grid; place-items:center; font-size:14px; font-weight:700; color:white; text-shadow:0 1px 2px #000,0 0 2px #000; }
  @media(pointer:coarse) {
    .track { min-height:32px; }
    .picker button.quick,.picker .close,.picker .original { min-width:44px; min-height:44px; }
  }
`;
