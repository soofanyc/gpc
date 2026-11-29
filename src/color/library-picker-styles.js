import { css } from 'lit';

export const libraryPickerStyles = css`
  .field {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 10px;
    border: 1px solid var(--pc-line);
    border-radius: 10px;
    background: var(--pc-bg);
  }
  .field > strong {
    font-size: 13px;
    font-weight: 600;
    margin-inline-end: auto;
    overflow-wrap: anywhere;
  }
  button { border: 0; background: transparent; touch-action: manipulation; }
  svg {
    width: 15px;
    height: 15px;
    flex: none;
    stroke: currentColor;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.7;
  }
  #trigger {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    max-width: 72%;
    min-height: 28px;
    padding: 3px 8px;
    border: 1px solid var(--pc-line);
    border-radius: 7px;
    background: var(--pc-soft);
    font-size: 12px;
    text-align: start;
  }
  #trigger:hover:enabled {
    border-color: color-mix(in srgb, var(--pc-line) 75%, currentColor 25%);
    background: var(--pc-tint);
  }
  #trigger .swatch {
    width: 44px;
    height: 12px;
    border-radius: 3px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent);
  }
  #trigger svg { width: 14px; height: 14px; color: var(--pc-muted); transition: transform 140ms ease; }
  #trigger[aria-expanded='true'] svg { transform: rotate(180deg); }
  .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .swatch {
    display: block;
    flex: none;
    width: 92px;
    height: 13px;
    overflow: hidden;
    border-radius: 4px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent);
  }
  gpc-scale-strip { display: block; width: 100%; height: 100%; border-radius: inherit; }

  #choices {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 0;
    display: flex;
    flex-flow: column;
    overflow: hidden;
    border: 1px solid var(--pc-line);
    border-radius: 10px;
    box-shadow: 0 8px 24px #16282022;
    background: linear-gradient(var(--pc-bg), var(--pc-bg)), Canvas;
    color: inherit;
    font: inherit;
  }
  #choices:not(:popover-open) { display: none; }
  .pop-header {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--pc-line);
  }
  .pop-header strong { font-size: 12px; font-weight: 600; }
  .add {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px 7px;
    border-radius: 6px;
    color: var(--pc-accent);
    font-size: 12px;
    font-weight: 500;
  }
  .add:hover:enabled { background: var(--pc-tint); }
  .add svg { width: 14px; height: 14px; }

  .list-body {
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 5px;
  }
  ul { padding: 0; margin: 0; list-style: none; display: grid; gap: 2px; }
  .preset-row {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-inline-end: 5px;
    border-radius: 7px;
  }
  .preset-row:hover, .preset-row:focus-within { background: var(--pc-soft); }
  .preset-row[data-active] { background: var(--pc-tint); }
  .choice {
    flex: 1;
    min-width: 0;
    min-height: 32px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px;
    font-size: 12px;
    text-align: start;
  }
  .choice[aria-pressed='true'], .choice:hover:enabled { background: transparent; }
  .choice .name { flex: 1; }
  .row-tail {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 22px;
  }
  .mark {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    color: var(--pc-accent);
  }
  .mark svg { width: 14px; height: 14px; }
  .row-actions { display: none; align-items: center; gap: 1px; }
  .preset-row:hover .mark, .preset-row:focus-within .mark { display: none; }
  .preset-row:hover .row-actions, .preset-row:focus-within .row-actions { display: flex; }
  .row-btn {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 5px;
    color: var(--pc-muted);
  }
  .row-btn:hover:enabled { background: var(--pc-bg); color: inherit; }
  .row-btn.danger:hover:enabled { color: var(--pc-error); }
  .row-btn svg { width: 14px; height: 14px; }

  .bottom {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-top: 1px solid var(--pc-line);
    background: var(--pc-soft);
    font-size: 12px;
    color: var(--pc-muted);
  }
  .bottom > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .undo {
    flex: none;
    padding: 2px 6px;
    border-radius: 5px;
    color: var(--pc-accent);
    font-size: 12px;
    font-weight: 500;
  }
  .undo:hover:enabled { background: var(--pc-tint); }
  .sr { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; }
  .empty { margin: 10px 8px; color: var(--pc-muted); font-size: 12px; text-align: center; }
  @media (pointer: coarse) {
    #trigger, .choice { min-height: 40px; }
    .row-actions { display: flex; }
    .mark { display: none; }
    .row-btn { width: 34px; height: 34px; }
  }
`;
