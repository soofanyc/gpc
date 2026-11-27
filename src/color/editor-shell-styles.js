import { css } from 'lit';

/** The compact entry, modal shell and actions shared by the two color editors. */
export const colorEditorShell = css`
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
  header, footer, .tools { display:flex; align-items:center; }
  header { justify-content:space-between; gap:12px; padding:14px 20px 8px; }
  h2 { margin:0; min-width:0; overflow-wrap:anywhere; font-size:16px; font-weight:650; line-height:1.4; }
  .tools { gap:2px; position:relative; }
  .icon { display:grid; place-items:center; width:30px; height:30px; padding:0; border:0;
    border-radius:7px; background:transparent; color:var(--pc-muted); }
  .icon:hover:enabled, .icon[aria-expanded=true] { color:inherit; background:var(--pc-soft); }
  .icon svg { width:17px; height:17px; stroke:currentColor; stroke-width:1.65; fill:none;
    stroke-linecap:round; stroke-linejoin:round; }
  .menu { position:absolute; z-index:3; inset:calc(100% + 4px) 0 auto auto; width:184px; padding:5px;
    border:1px solid var(--pc-line); border-radius:9px; box-shadow:0 4px 16px #101c1826;
    background:linear-gradient(var(--pc-bg),var(--pc-bg)), Canvas; font-size:13px; }
  .menu > button { display:flex; align-items:center; justify-content:space-between; width:100%;
    padding:7px 8px; text-align:start; border:0; background:transparent; }
  .body { padding:8px 20px 16px; }
  footer { justify-content:flex-end; gap:8px; padding:10px 20px 12px; border-top:1px solid var(--pc-line); }
  footer button { min-height:32px; padding:4px 15px; font-size:13px; }
  .cancel { border-color:transparent; background:transparent; }
  .apply, .apply:hover:enabled { border-color:var(--pc-accent); background:var(--pc-accent); color:var(--pc-bg); }
  @media (max-width:440px) {
    header { padding-inline:14px; } .body, footer { padding-inline:14px; }
  }
  @media (pointer:coarse) {
    .icon, footer button { min-width:40px; min-height:42px; }
  }
`;
