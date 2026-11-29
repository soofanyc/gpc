import { css } from 'lit';

export const palettePickerStyles = css`
  :host { display:block; min-width:0; }
  .field { display:grid; gap:7px; padding:8px 10px; border:1px solid var(--pc-line); border-radius:8px; background:var(--pc-bg); }
  .caption { display:flex; align-items:center; gap:3px; min-width:0; }
  .caption-main { display:inline-flex; align-items:center; gap:3px; margin-inline-end:auto; min-width:0; }
  .caption-main > gpc-reset { margin-inline-start:-4px; }
  .caption strong { min-width:0; font-size:12px; font-weight:600; overflow-wrap:anywhere; }
  #trigger { flex:0 1 auto; max-width:56%; min-height:26px; padding:2px 8px; gap:4px; border:1px solid var(--pc-line);
    border-radius:6px; background:var(--pc-soft); color:inherit; font-size:12px; font-weight:500; }
  #trigger:hover:enabled { border-color:var(--pc-accent); }
  #trigger span, .preset-name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  #trigger svg { width:13px; height:13px; color:var(--pc-muted); }
  .icon-action { display:grid; place-items:center; width:26px; height:26px; padding:0; border:0; border-radius:6px;
    background:transparent; color:var(--pc-muted); flex:none; }
  .icon-action:hover:enabled { background:var(--pc-soft); color:inherit; }
  .icon-action svg { width:14px; height:14px; }
  .colors { display:grid; gap:4px; grid-template-columns:repeat(8,minmax(0,1fr)); padding:4px;
    border:1px solid var(--pc-line); border-radius:6px; background:var(--pc-soft); }
  .colors > .swatch { grid-column:1 / -1; height:16px; border-radius:4px; }
  .overflow-toggle { display:grid; place-items:center; height:22px; padding:0 2px; border:0; border-radius:4px;
    background:var(--pc-bg); color:var(--pc-muted); font:500 11px/1 ui-monospace,monospace; }
  .overflow-toggle:hover:enabled { color:inherit; background:var(--pc-tint); }
  #choices { padding:0; border-radius:10px; box-shadow:0 10px 28px #101c2330; }
  #choices:popover-open { display:flex; flex-direction:column; }
  header.pop-header { display:flex; align-items:center; justify-content:space-between; gap:8px;
    padding:7px 10px; border-bottom:1px solid var(--pc-line); background:linear-gradient(var(--pc-bg),var(--pc-bg)),Canvas; }
  header.pop-header strong { font-size:12px; font-weight:600; }
  header .add { flex:none; width:auto; min-height:24px; padding:2px 6px; gap:3px; border:0; border-radius:5px;
    background:transparent; color:var(--pc-accent); font-size:12px; font-weight:500; }
  header .add:hover:enabled { background:var(--pc-soft); }
  header .add svg { width:13px; height:13px; }
  .list-body { flex:1; min-height:0; overflow-y:auto; padding:4px; }
  ul { display:grid; gap:2px; padding:0; margin:0; list-style:none; }
  .preset-row { position:relative; display:flex; align-items:center; gap:4px; border-radius:6px; padding-inline-end:4px; }
  .preset-row[data-active] { background:var(--pc-tint); }
  .preset-row:hover, .preset-row:focus-within { background:var(--pc-soft); }
  .choice { flex:1; min-width:0; display:grid; grid-template-columns:minmax(min(6.5em,40%),.78fr) minmax(0,1.4fr);
    gap:8px; align-items:center; text-align:start; min-height:34px; padding:4px 8px; border:0; border-radius:6px;
    background:transparent; color:inherit; font-size:12px; }
  .choice:hover:enabled { background:transparent; }
  .choice[aria-pressed=true] { background:transparent; }
  .seg-strip { display:flex; align-items:center; gap:2px; min-width:0; }
  .seg-pill { flex:1; max-width:16px; height:14px; border-radius:3px; overflow:hidden;
    box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 16%,transparent); }
  .seg-pill i { display:block; width:100%; height:100%; }
  .seg-more { flex:none; font:500 11px/1 ui-monospace,monospace; color:var(--pc-muted); padding-inline-start:2px; }
  .row-tail { position:relative; flex:none; display:flex; align-items:center; justify-content:flex-end; min-width:20px; }
  .mark { display:grid; place-items:center; width:20px; height:20px; color:var(--pc-accent); }
  .mark svg { width:14px; height:14px; }
  .row-actions { display:none; align-items:center; gap:1px; }
  .preset-row:hover .row-actions, .preset-row:focus-within .row-actions { display:inline-flex; }
  .preset-row:hover .mark, .preset-row:focus-within .mark { display:none; }
  .row-btn { display:grid; place-items:center; width:24px; height:24px; padding:0; border:0; border-radius:5px;
    background:transparent; color:var(--pc-muted); }
  .row-btn:hover:enabled { background:var(--pc-bg); color:inherit; }
  .row-btn.danger:hover:enabled { color:var(--pc-error); }
  .row-btn svg { width:13px; height:13px; }
  .bottom { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px;
    border-top:1px solid var(--pc-line); background:var(--pc-soft); font-size:12px; margin:0; }
  .bottom span { color:var(--pc-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .bottom .undo { flex:none; padding:2px 6px; min-height:24px; border:0; background:transparent; color:var(--pc-accent); font-weight:500; }
  @media(pointer:coarse) {
    #trigger, .icon-action, .choice, .row-btn { min-height:38px; }
    .icon-action, .row-btn { min-width:36px; }
    .row-actions { display:inline-flex; }
    .mark { display:none; }
  }
`;
