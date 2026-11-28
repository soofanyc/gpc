import { css } from 'lit';

export const paletteEditorStyles = css`
  dialog { width:min(368px,calc(100% - 24px)); border-radius:12px; }
  dialog[data-sheet][open] { display:flex; flex-flow:column; border-radius:10px; }
  dialog[data-sheet] .body { align-content:start; flex:1; overflow:auto; min-height:0; }
  dialog[data-sheet]::backdrop { background:transparent; }
  .body { display:grid; gap:10px; padding:12px 14px; }
  header { position:sticky; top:0; z-index:1; padding:8px 10px; gap:6px; border-bottom:1px solid var(--pc-line);
    background:linear-gradient(var(--pc-bg),var(--pc-bg)), Canvas; }
  h2 { margin-inline-end:auto; font-size:13px; font-weight:600; }
  p { margin:0; }
  .name { display:grid; gap:4px; }
  .name input { width:100%; min-height:30px; padding:4px 8px; font-size:13px; }
  .track-card { border:1px solid var(--pc-line); border-radius:8px; background:var(--pc-soft); overflow:hidden; }
  .track-grid { display:grid; grid-template-columns:repeat(var(--columns,6),minmax(0,1fr)); gap:6px; padding:8px; user-select:none; }
  .slots { display:contents; }
  .slot, .slot:hover:enabled, .slot[aria-pressed=true] { position:relative; display:block; min-width:0; padding:0; height:30px;
    border:0; border-radius:5px; background:transparent; cursor:grab; touch-action:none; }
  .cell, .cell i { display:block; height:100%; border-radius:inherit; }
  .cell i { box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 14%,transparent); }
  .slot em { position:absolute; right:2px; bottom:2px; padding:0 3px; border-radius:3px; font:500 10px/1.3 ui-monospace,monospace;
    font-style:normal; background:color-mix(in srgb,var(--pc-bg) 84%,transparent); color:inherit; pointer-events:none; }
  .slot[aria-pressed=true] .cell { box-shadow:0 0 0 2px var(--pc-soft), 0 0 0 3.5px var(--pc-accent); transform:translateY(-1px); }
  .track-grid[data-dragging] .slot { cursor:grabbing; }
  .track-grid[data-dragging] .slot[aria-pressed=true] .cell { transform:translateY(-2px); }
  .slot-add { display:grid; place-items:center; height:30px; padding:0; border:1px dashed var(--pc-line); border-radius:5px;
    background:transparent; color:var(--pc-muted); }
  .slot-add:hover:enabled { border-color:var(--pc-accent); color:inherit; background:var(--pc-bg); }
  .slot-add svg { width:14px; height:14px; stroke:currentColor; stroke-width:1.7; fill:none; stroke-linecap:round; }
  .slot-tools, .slot-tools > div, .library-actions { display:flex; align-items:center; gap:2px; }
  .slot-tools { justify-content:space-between; flex-wrap:wrap; gap:4px; padding:4px 6px; border-top:1px solid var(--pc-line); background:var(--pc-bg); }
  .slot-tools .icon { width:26px; height:26px; border-radius:5px; }
  .slot-tools .icon svg { width:15px; height:15px; }
  .slot-tools .danger:hover:enabled { color:var(--pc-error); }
  .extra { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 12px;
    padding:6px 8px; border-top:1px solid var(--pc-line); background:var(--pc-bg); }
  .order { display:grid; grid-template-columns:auto 68px; gap:8px; align-items:center; }
  .order > span { color:var(--pc-muted); font-size:12px; }
  .color-field { display:flex; align-items:center; gap:8px; padding:7px 8px; border:1px solid var(--pc-line); border-radius:8px; background:var(--pc-soft); }
  .color-field gpc-color { flex:1; min-width:0; }
  .slot-badge { flex:none; padding:2px 6px; border:1px solid var(--pc-line); border-radius:5px; background:var(--pc-bg);
    color:var(--pc-muted); font:500 12px/1.2 ui-monospace,monospace; }
  .plain { padding:4px 6px; min-height:26px; border:0; background:transparent; color:var(--pc-muted); font-size:12px; }
  .plain:hover:enabled { color:inherit; }
  .plain.save-preset { color:var(--pc-accent); }
  .library-actions { justify-content:space-between; gap:8px; border-top:1px solid var(--pc-line); padding-top:8px; }
  .library-actions .danger { color:var(--pc-error); }
  .entry .thumbnail { width:72px; height:18px; flex:none; }
  .entry-label { overflow-wrap:anywhere; }
  header .apply { min-height:28px; padding:3px 12px; font-size:12px; }
  @media(pointer:coarse) {
    .plain, .icon, .apply { min-height:40px; min-width:40px; }
    .slot, .slot-add { height:40px; }
  }
`;
