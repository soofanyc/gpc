import { css } from 'lit';

export const paletteEditorStyles = css`
  dialog { width:min(488px,calc(100% - 24px)); }
  dialog[data-sheet][open] { display:flex; flex-flow:column; border-radius:8px; }
  dialog[data-sheet] .body { align-content:start; flex:1; overflow:auto; min-height:0; }
  dialog[data-sheet]::backdrop { background:transparent; }
  .library-actions { display:flex; gap:10px; }
  .library-actions .danger { color:var(--pc-error); }
  .body { display:grid; gap:15px; }
  h2 { font-size:18px; }
  h3, p { margin:0; }
  h3 { font-size:14px; }
  .name { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 12px; align-items:center; }
  .name input { width:100%; min-height:32px; }
  .name .error { grid-column:2; }
  .name label, .field-label { font-size:13px; color:var(--pc-muted); }
  .bar, .group-name, .actions { display:flex; align-items:center; gap:7px; }
  .bar { justify-content:space-between; margin-bottom:6px; }
  .plain { padding:4px; min-height:28px; border:0; background:transparent; color:var(--pc-muted); font-size:13px; }
  .slots { display:grid; grid-template-columns:repeat(var(--columns,1),minmax(0,1fr)); gap:5px; user-select:none; }
  .slot, .slot:hover:enabled, .slot[aria-pressed=true] { display:grid; grid-template-rows:46px auto; gap:4px;
    min-width:0; padding:0; border:0; border-radius:5px; background:transparent; cursor:grab; touch-action:none; }
  .cell { display:block; border-radius:5px; }
  .cell i { display:block; height:100%; border-radius:inherit; box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 10%,transparent); }
  .index, .count, .hint, .status { font-size:12px; color:var(--pc-muted); font-variant-numeric:tabular-nums; }
  .slot[aria-pressed=true] .cell { outline:2px solid currentColor; outline-offset:1px; }
  .slot[aria-pressed=true] .index { font-weight:650; color:inherit; }
  .slots[data-dragging] .slot { cursor:grabbing; }
  .slots[data-dragging] .slot[aria-pressed=true] .cell { transform:translateY(-2px); }
  .hint { margin-top:5px; }
  .fields { display:grid; grid-template-columns:minmax(0,1.45fr) minmax(0,.91fr) minmax(0,1.12fr); gap:10px; }
  .fields > div { min-width:0; }
  .field-label { display:block; margin-bottom:5px; }
  .status { margin-inline-end:auto; }
  .entry .thumbnail { width:72px; height:18px; flex:none; }
  .entry-label { overflow-wrap:anywhere; }
  @media(max-width:440px) {
    .fields { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .fields > :first-child { grid-column:1 / -1; }
  }
  @media(max-width:405px) {
    .fields { grid-template-columns:1fr; gap:8px; }
    .fields > div { display:grid; grid-template-columns:65px minmax(0,1fr); gap:8px; align-items:center; }
    .field-label { margin:0; }
  }
  @media(pointer:coarse) {
    .plain, .icon, footer button { min-height:44px; min-width:44px; }
    .slot { grid-template-rows:44px auto; }
  }
`;
