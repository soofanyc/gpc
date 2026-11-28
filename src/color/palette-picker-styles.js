import { css } from 'lit';

export const palettePickerStyles = css`
  :host { display:block; min-width:0; }
  .field { display:grid; gap:4px; padding:0; border:0; background:transparent; }
  .caption { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0; }
  .caption strong, .caption span { min-width:0; overflow-wrap:anywhere; }
  .caption strong { font-weight:600; }
  .caption small, .secondary { color:var(--pc-muted); font-size:.91em; }
  .caption small { white-space:nowrap; }
  #trigger, .organize, header button, .add { width:auto; flex:none; min-height:28px; padding:3px 5px; }
  #trigger { padding-inline:9px; color:var(--pc-accent); background:var(--pc-tint); font-weight:600; }
  .organize { color:var(--pc-muted); }
  .colors { display:grid; gap:4px; grid-template-columns:repeat(auto-fit,minmax(min(100%,34px),1fr)); }
  .colors > .swatch { grid-column:1 / -1; }
  .swatch { width:100%; height:12px; border-radius:4px; }
  #choices { padding:0; }
  header, .bottom { position:sticky; z-index:1; background:linear-gradient(var(--pc-bg),var(--pc-bg)),Canvas; padding:8px 12px; }
  header { top:0; border-bottom:1px solid var(--pc-line); }
  header button, .add { color:var(--pc-accent); }
  .bottom { bottom:0; margin:0; }
  ul { padding:4px 6px; }
  .choice, .more.choice { display:grid; width:100%; gap:6px; padding:8px; border-radius:6px; }
  .choice[aria-pressed=true] { background:var(--pc-tint); }
  .choice:hover:enabled { background:var(--pc-soft); }
  #choices[data-sheet]:popover-open { display:flex; flex-direction:column; }
  .list-body { flex:1; min-height:0; overflow-y:auto; }
  .more.choice { color:inherit; }
  .library-note { margin:10px 14px; color:var(--pc-muted); font-size:.92em; }
  .bottom { display:flex; align-items:center; justify-content:space-between; gap:8px; }
  .bottom small { color:var(--pc-muted); }
  #choices[data-sheet] ul { padding:7px 15px; }
  header.caption strong { font-size:1.1em; }
  @media(pointer:coarse) {
    .colors { grid-template-columns:repeat(auto-fit,minmax(min(100%,44px),1fr)); }
    #trigger, .organize, header button, .add { min-height:44px; }
  }
`;
