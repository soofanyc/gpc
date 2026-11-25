import { css } from 'lit';

export const rampPickerStyles = css`
  .field { display:flex; align-items:center; gap:12px; padding:7px 8px 7px 12px;
    border:1px solid var(--pc-line); border-radius:10px; background:var(--pc-bg); }
  .field > span { overflow-wrap:anywhere; }
  button { border:0; background:transparent; touch-action:manipulation; }
  #trigger, .choice, .add { display:flex; align-items:center; gap:10px; text-align:start; }
  #trigger { flex:1; background:var(--pc-soft); }
  #trigger svg, .choice svg { margin-inline-start:auto; }
  #trigger[aria-expanded=true] svg { transform:rotate(180deg); }
  .name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  svg { width:16px; height:16px; flex:none; stroke:currentColor; fill:none;
    stroke-linecap:round; stroke-linejoin:round; stroke-width:1.7; }
  .swatch { display:block; flex:none; width:min(34%,100px); height:16px; overflow:hidden; border-radius:4px; }
  #trigger .swatch { width:min(25%,64px); height:15px; }
  gpc-scale-strip { display:block; width:100%; height:100%; border-radius:inherit; }
  #choices { position:fixed; inset:auto; margin:0; padding:6px; overflow:auto; overscroll-behavior:contain;
    border:1px solid var(--pc-line); border-radius:10px; box-shadow:0 5px 20px #16282022;
    background:linear-gradient(var(--pc-bg),var(--pc-bg)), Canvas; color:inherit; font:inherit; }
  ul { padding:0; margin:0; list-style:none; }
  .row { gap:0; border-radius:6px; }
  .row:hover, .row:focus-within { background:var(--pc-soft); }
  .row[data-active] { background:var(--pc-tint); }
  .choice { flex:1; gap:12px; }
  .choice[aria-pressed=true] { background:transparent; }
  .choice svg { color:var(--pc-accent); }
  .more { display:grid; place-items:center; width:34px; color:var(--pc-muted); }
  .more[aria-expanded=true] { color:var(--pc-accent); background:var(--pc-soft); }
  #trigger, .choice, .more, .add { min-height:36px; }
  .operations { display:flex; flex-wrap:wrap; gap:2px; padding:3px; margin:2px 0 5px;
    border-radius:6px; background:var(--pc-soft); }
  .operations button, footer button { font-size:.92em; min-height:31px; }
  .operations button:hover:enabled { background:var(--pc-bg); }
  .danger { color:var(--pc-error); }
  .operations .danger { margin-inline-start:auto; }
  .bottom { border-top:1px solid var(--pc-line); margin-top:4px; padding-top:4px; }
  .add { width:100%; color:var(--pc-muted); }
  .sr { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
  .empty { margin:7px 8px; color:var(--pc-muted); }
  form { display:grid; gap:9px; padding:8px; }
  form p, form label { display:flex; align-items:center; gap:9px; margin:0; overflow-wrap:anywhere; }
  form p .swatch { width:40px; height:12px; }
  form label { color:var(--pc-muted); font-size:.92em; }
  input { flex:1; color:var(--gpc-ink, inherit); }
  footer { display:flex; justify-content:flex-end; align-items:center; gap:6px; }
  footer .primary { background:var(--pc-accent); color:var(--pc-bg); }
  footer .primary:hover:enabled { background:color-mix(in srgb,var(--pc-accent) 90%,black); }
  @media (pointer:coarse) {
    #trigger, #choices button, input { min-height:44px; }
    .more { width:44px; }
  }
`;
