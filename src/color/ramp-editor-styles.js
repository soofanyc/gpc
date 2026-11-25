import { css } from 'lit';

export const rampEditorStyles = css`
  :host([dialog-only]) { display:contents; }
  :host([dialog-only]) .entry { display:none; }
  .entry { display:flex; align-items:center; gap:10px; width:100%; text-align:start; min-height:38px; }
  .entry .thumbnail { width:52px; height:15px; }
  .entry .edit { margin-inline-start:auto; color:var(--pc-muted); font-size:.88em; }
  .thumbnail { display:block; border-radius:4px; overflow:hidden; }
  gpc-scale-strip { display:block; width:100%; height:100%; border-radius:inherit; }
  dialog { width:min(448px,calc(100% - 24px)); max-height:calc(100dvh - 24px); padding:0; overflow:auto;
    border:1px solid var(--pc-line); border-radius:16px; color:inherit; font:inherit;
    background:linear-gradient(var(--pc-bg),var(--pc-bg)), Canvas; box-shadow:0 16px 60px #11201b30; }
  dialog::backdrop { background:rgb(16 26 26 / 32%); }
  header, footer, .tools, .paging, .unit { display:flex; align-items:center; }
  header { justify-content:space-between; gap:12px; padding:14px 20px 8px; }
  h2 { margin:0; min-width:0; overflow-wrap:anywhere; font-size:16px; font-weight:650; line-height:1.4; }
  .name-field { flex:1; min-width:0; }
  #ramp-name { width:100%; font-size:16px; font-weight:600; line-height:1.4; }
  #ramp-name[aria-invalid=true] { border-color:var(--pc-error); }
  #name-error { display:block; }
  .tools { gap:2px; position:relative; }
  .icon { display:grid; place-items:center; width:30px; height:30px; padding:0; border:0;
    border-radius:7px; background:transparent; color:var(--pc-muted); }
  .icon:hover:enabled, .icon[aria-expanded=true] { color:inherit; background:var(--pc-soft); }
  .icon svg { width:17px; height:17px; stroke:currentColor; stroke-width:1.65; fill:none;
    stroke-linecap:round; stroke-linejoin:round; }
  .divider { align-self:center; width:1px; height:15px; margin:0 4px; background:var(--pc-line); }
  .menu { position:absolute; z-index:3; inset:calc(100% + 4px) 0 auto auto; width:184px; padding:5px;
    border:1px solid var(--pc-line); border-radius:9px; box-shadow:0 4px 16px #101c1826;
    background:linear-gradient(var(--pc-bg),var(--pc-bg)), Canvas; font-size:13px; }
  .menu > button { display:flex; align-items:center; justify-content:space-between; width:100%;
    padding:7px 8px; text-align:start; border:0; background:transparent; }
  .menu .thumbnail { width:34px; height:9px; }
  .paging { justify-content:space-between; border-top:1px solid var(--pc-line); margin-top:3px; padding:4px 4px 0; }
  .paging output { font-variant-numeric:tabular-nums; }
  .body { padding:8px 20px 16px; }
  .ruler { position:relative; height:46px; margin:0 0 18px; touch-action:none; }
  .ruler .bar { position:absolute; inset:0; border-radius:8px; overflow:hidden; }
  .track { position:absolute; inset:0 12px; }
  .track gpc-scale-strip { border-radius:0; }
  .bar::before, .bar::after { content:''; position:absolute; width:12px; inset-block:0; }
  .bar::before { left:0; background:var(--first); }
  .bar::after { right:0; background:var(--last); }
  .handle { position:absolute; z-index:1; top:50%; width:24px; height:100%; border:0; min-height:0;
    transform:translate(-50%,-50%); padding:0; background:transparent; cursor:ew-resize; touch-action:none; }
  .handle[aria-readonly=true] { cursor:pointer; }
  .handle:hover:enabled, .handle:focus-visible { background:transparent; outline:0; }
  .handle[data-selected] { z-index:2; }
  .pin { display:block; margin:auto; width:15px; height:15px; border-radius:50%; border:2px solid white;
    box-shadow:0 0 0 1px #15211d80, 0 1px 4px #13211b42; overflow:hidden; }
  .pin i { display:block; height:100%; }
  .handle[data-selected] .pin { width:19px; height:19px; box-shadow:0 0 0 2px #26372f; }
  .handle:focus-visible .pin { outline:2px solid white; outline-offset:3px; }
  .reading { position:absolute; z-index:2; top:calc(100% + 1px); transform:translateX(-50%); font-size:10px;
    line-height:14px; font-variant-numeric:tabular-nums; color:var(--pc-muted); pointer-events:none; }
  .ruler:not([data-dragging]):not(:has(.handle:focus-visible)) .reading { visibility:hidden; }
  .fields { display:grid; grid-template-columns:minmax(112px,1.5fr) repeat(2,minmax(64px,1fr)); gap:10px; }
  .fields.no-alpha { grid-template-columns:1.5fr 1fr; }
  .fields > * { display:grid; align-content:start; min-width:0; gap:5px; }
  .field-name { color:var(--pc-muted); font-size:12px; }
  .unit { gap:2px; padding:0 8px; border:1px solid var(--pc-line); border-radius:6px; color:var(--pc-muted); }
  .unit:focus-within { border-color:var(--pc-accent); }
  .unit:has([aria-invalid=true]) { border-color:var(--pc-error); }
  .unit input { width:100%; min-height:30px; padding:3px 0; border:0; background:transparent; color:inherit;
    font:13px/1.4 ui-monospace, monospace; appearance:textfield; }
  .unit input:focus-visible { outline:none; }
  .unit input::-webkit-inner-spin-button { appearance:none; }
  .unit span { font-size:12px; }
  .error { margin:6px 0 0; }
  footer { justify-content:flex-end; gap:8px; padding:10px 20px 12px; border-top:1px solid var(--pc-line); }
  footer button { min-height:32px; padding:4px 15px; font-size:13px; }
  .cancel { border-color:transparent; background:transparent; }
  .apply, .apply:hover:enabled { border-color:var(--pc-accent); background:var(--pc-accent); color:var(--pc-bg); }
  @media (max-width:440px) {
    header { padding-inline:14px; } .body, footer { padding-inline:14px; }
    .fields { grid-template-columns:1fr 1fr; } .color-field { grid-column:1 / -1; }
    .fields.no-alpha .color-field { grid-column:auto; }
  }
  @media (pointer:coarse) {
    .icon, footer button { min-width:40px; min-height:42px; }
    .handle { width:40px; }
    .unit input { font-size:16px; }
  }
`;
