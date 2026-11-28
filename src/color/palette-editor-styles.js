import { css } from 'lit';

export const paletteEditorStyles = css`
  dialog { width:min(488px,calc(100% - 24px)); }
  dialog[data-sheet][open] { display:flex; flex-flow:column; border-radius:8px; }
  dialog[data-sheet] .body { align-content:start; flex:1; overflow:auto; min-height:0; }
  dialog[data-sheet]::backdrop { background:transparent; }
  .body { display:grid; gap:14px; padding:15px 20px; }
  header { position:sticky; top:0; z-index:1; padding:8px 14px; gap:6px; border-bottom:1px solid var(--pc-line);
    background:linear-gradient(var(--pc-bg),var(--pc-bg)), Canvas; }
  h2 { margin-inline-end:auto; font-size:1.1em; }
  p { margin:0; }
  .name, .color-field, .order { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 12px; align-items:center; }
  .name input { width:100%; min-height:32px; }
  .name .error { grid-column:2; }
  .name label, .color-field > span, .order > span { color:var(--pc-muted); font-size:.94em; }
  .slots { display:grid; grid-template-columns:repeat(var(--columns,1),minmax(0,1fr)); gap:5px; user-select:none; }
  .slot, .slot:hover:enabled, .slot[aria-pressed=true] { display:block; min-width:0; padding:0; height:32px;
    border:0; border-radius:5px; background:transparent; cursor:grab; touch-action:none; }
  .cell, .cell i { display:block; height:100%; border-radius:inherit; }
  .cell i { box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 10%,transparent); }
  .slot[aria-pressed=true] .cell { outline:2px solid currentColor; outline-offset:1px; }
  .slots[data-dragging] .slot { cursor:grabbing; }
  .slots[data-dragging] .slot[aria-pressed=true] .cell { transform:translateY(-2px); }
  .slot-tools, .slot-tools > div, .library-actions { display:flex; align-items:center; gap:2px; }
  .slot-tools { justify-content:space-between; flex-wrap:wrap; gap:3px; margin-top:6px; }
  .extra { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 12px; padding:7px 0; }
  .order { grid-template-columns:auto 65px; }
  .plain { padding:4px 6px; min-height:28px; border:0; background:transparent; color:var(--pc-muted); }
  .library-actions { gap:8px; border-top:1px solid var(--pc-line); padding-top:8px; }
  .library-actions .danger { color:var(--pc-error); }
  .entry .thumbnail { width:72px; height:18px; flex:none; }
  .entry-label { overflow-wrap:anywhere; }
  @media(pointer:coarse) {
    .plain, .icon, .apply { min-height:44px; min-width:44px; }
    .slot { height:44px; }
  }
`;
