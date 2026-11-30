import { css } from 'lit';

export const insetStyles = css`
  :host { container-type: inline-size; }
  .heading { padding: 0 2px 5px; font-size: 12px; }
  .diagram {
    display: grid; grid-template: 'a top b' auto 'left track right' 112px 'c bottom d' auto /
      clamp(44px, 17%, 64px) minmax(0, 1fr) clamp(44px, 17%, 64px);
    align-items: center; gap: 3px; padding: 8px; border: 1px solid var(--pc-line);
    border-radius: 9px; background-color: var(--pc-soft);
    background-image: radial-gradient(color-mix(in srgb, var(--pc-muted) 21%, transparent) .7px, transparent .8px);
    background-size: 8px 8px;
  }
  .top.edge { grid-area: top; } .right.edge { grid-area: right; }
  .bottom.edge { grid-area: bottom; } .left.edge { grid-area: left; }
  .edge {
    z-index: 1; justify-self: center; display: flex; align-items: center; gap: 2px; width: 100%; max-width: 66px;
    height: 32px; padding: 0 4px; border: 1px solid var(--pc-line); border-radius: 6px;
    background: var(--pc-bg); color: var(--pc-muted); font-size: 11px;
  }
  .edge[data-active=true] { border-color: var(--pc-accent); color: var(--pc-accent); }
  .edge:focus-within { outline: 2px solid var(--pc-accent); outline-offset: 1px; }
  .edge input {
    width: 100%; height: 100%; appearance: textfield; border: 0; border-radius: 0; background: transparent;
    padding: 0; text-align: center; outline: 0; color: inherit; font: 500 13px/1 system-ui; font-variant-numeric: tabular-nums;
  }
  .edge input::-webkit-inner-spin-button, .edge input::-webkit-outer-spin-button { appearance: none; margin: 0; }
  .edge input[aria-invalid=true] { color: var(--pc-error); }
  .track { position: relative; grid-area: track; align-self: stretch; }
  .core {
    position: absolute; display: grid; place-content: center; justify-items: center; gap: 2px; user-select: none;
    border: 1px solid var(--pc-accent); border-radius: 5px; background: var(--pc-tint); line-height: 1.25;
  }
  .core strong { font-size: 13px; }
  .core small { white-space: nowrap; color: var(--pc-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
  .grip, .grip:hover:enabled {
    position: absolute; display: grid; place-items: center; padding: 0; border: 0; border-radius: 6px;
    background: transparent; touch-action: none; -webkit-touch-callout: none; user-select: none;
  }
  .grip.left, .grip.right { top: 50%; width: 32px; height: 36px; transform: translate(-50%, -50%); cursor: ew-resize; }
  .grip.top, .grip.bottom { left: 50%; width: 36px; height: 32px; transform: translate(-50%, -50%); cursor: ns-resize; }
  .grip.left { left: 0; } .grip.right { left: 100%; } .grip.top { top: 0; } .grip.bottom { top: 100%; }
  .grip span {
    display: grid; place-items: center; border-radius: 8px; pointer-events: none;
    background: var(--pc-accent); box-shadow: 0 0 0 2px var(--pc-soft);
  }
  .grip.left span, .grip.right span { width: 9px; height: 24px; }
  .grip.top span, .grip.bottom span { width: 24px; height: 9px; }
  .grip span::after { content: ''; width: 2px; height: 2px; border-radius: 50%; background: var(--pc-bg); }
  .grip:is(.left,.right) span::after { box-shadow: 0 -4px var(--pc-bg), 0 4px var(--pc-bg); }
  .grip:is(.top,.bottom) span::after { box-shadow: -4px 0 var(--pc-bg), 4px 0 var(--pc-bg); }
  .grip:is(:hover,:focus-visible,[data-active=true]) span {
    box-shadow: 0 0 0 2px var(--pc-bg), 0 0 0 3px var(--pc-accent);
  }
  .actions { display: flex; justify-content: space-between; align-items: center; gap: 4px; margin-top: 6px; flex-wrap: wrap; }
  .link { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; }
  .link input {
    appearance: none; width: 27px; height: 16px; padding: 0; margin: 0; border-radius: 12px;
    background: var(--pc-soft); position: relative; cursor: pointer;
  }
  .link input::after {
    content: ''; position: absolute; width: 10px; height: 10px; left: 2px; top: 2px;
    border-radius: 50%; background: var(--pc-muted);
  }
  .link input:checked { background: var(--pc-accent); border-color: var(--pc-accent); }
  .link input:checked::after { left: 13px; background: var(--pc-bg); }
  .reset { min-height: 29px; font-size: 12px; }
  .sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); }
  .error { margin: 4px 0; }
  @container (max-width: 215px) {
    .diagram { padding: 4px; gap: 1px; }
    .core small { display: none; }
  }
  @media (pointer: coarse) {
    .grip:is(.left,.right,.top,.bottom) { width: 44px; height: 44px; }
    .edge, .link, .reset { min-height: 44px; }
    .edge input { font-size: 16px; }
  }
  @media (forced-colors: active) {
    .grip span { border: 2px solid ButtonText; }
    .link input:checked { outline: 2px solid Highlight; }
  }
`;
