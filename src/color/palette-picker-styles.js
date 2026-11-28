import { css } from 'lit';

export const palettePickerStyles = css`
  :host { display:block; min-width:0; }
  .field { display:grid; gap:7px; padding:0; border:0; background:transparent; }
  .caption { display:flex; align-items:center; gap:5px; min-width:0; }
  .caption strong { margin-inline-end:auto; min-width:0; font-weight:600; overflow-wrap:anywhere; }
  #trigger, .organize, header button { min-height:30px; padding:4px 6px; }
  #trigger { flex:0 1 auto; max-width:55%; padding-inline:9px; gap:4px; color:var(--pc-accent); background:var(--pc-tint); }
  #trigger span, .preset-name { min-width:0; overflow-wrap:anywhere; }
  .organize { color:var(--pc-muted); }
  .colors { display:grid; gap:5px; grid-template-columns:repeat(var(--columns,1),minmax(0,1fr)); }
  .colors > .swatch { grid-column:1 / -1; }
  .swatch { width:100%; height:14px; border-radius:4px; }
  #choices { padding:0; }
  header, .bottom { position:sticky; z-index:1; padding:8px 12px; background:linear-gradient(var(--pc-bg),var(--pc-bg)),Canvas; }
  header { top:0; border-bottom:1px solid var(--pc-line); }
  header.caption strong { font-size:1.1em; }
  .back { display:grid; place-items:center; min-width:30px; }
  header .add { flex:none; width:auto; gap:3px; color:var(--pc-accent); }
  ul, #choices[data-sheet] ul { display:grid; gap:3px; padding:8px 12px; }
  .choice, .more.choice { display:grid; grid-template-columns:minmax(min(7em,44%),.85fr) minmax(0,1.48fr) 16px;
    gap:8px; align-items:center; text-align:start; width:100%; min-height:42px; padding:6px 9px; border-radius:6px; color:inherit; }
  .choice[aria-pressed=true] { background:var(--pc-tint); }
  .choice:hover:enabled { background:var(--pc-soft); }
  .mark { display:grid; place-items:center; }
  .mark svg { width:14px; height:14px; }
  #choices[data-sheet]:popover-open { display:flex; flex-direction:column; }
  .list-body { flex:1; min-height:0; overflow-y:auto; }
  .bottom { bottom:0; margin:0; }
  @media(pointer:coarse) {
    #trigger, .organize, #choices button { min-height:44px; }
    .organize, .back { min-width:44px; }
  }
`;
