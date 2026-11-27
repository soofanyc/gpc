import { css } from 'lit';
import { colorEditorShell } from './editor-shell-styles.js';

export const rampEditorStyles = [colorEditorShell, css`
  .paging, .unit { display:flex; align-items:center; }
  .name-field { flex:1; min-width:0; }
  #ramp-name { width:100%; font-size:16px; font-weight:600; line-height:1.4; }
  #ramp-name[aria-invalid=true] { border-color:var(--pc-error); }
  #name-error { display:block; }
  .divider { align-self:center; width:1px; height:15px; margin:0 4px; background:var(--pc-line); }
  .menu .thumbnail { width:34px; height:9px; }
  .paging { justify-content:space-between; border-top:1px solid var(--pc-line); margin-top:3px; padding:4px 4px 0; }
  .paging output { font-variant-numeric:tabular-nums; }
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
  @media (max-width:440px) {
    .fields { grid-template-columns:1fr 1fr; } .color-field { grid-column:1 / -1; }
    .fields.no-alpha .color-field { grid-column:auto; }
  }
  @media (pointer:coarse) {
    .handle { width:40px; }
    .unit input { font-size:16px; }
  }
`];
