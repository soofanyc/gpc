import { css } from 'lit';
import { colorEditorShell } from '../shared/editor-shell-styles.js';

export const rampEditorStyles = [colorEditorShell, css`
  dialog { width: min(392px, calc(100% - 24px)); border-radius: 12px; }
  header { padding: 9px 12px; border-bottom: 1px solid var(--pc-line); gap: 8px; }
  h2 { font-size: 13px; font-weight: 600; }
  header .icon { width: 26px; height: 26px; border-radius: 6px; }
  header .icon svg { width: 15px; height: 15px; }
  .body { display: grid; gap: 10px; padding: 12px 14px; }

  .name-field { display: grid; gap: 4px; }
  #ramp-name { width: 100%; min-height: 32px; padding: 4px 9px; font-size: 13px; font-weight: 500; border-radius: 7px; }
  #ramp-name[aria-invalid='true'] { border-color: var(--pc-error); }
  #name-error { display: block; margin: 0; }

  .ruler-card {
    border: 1px solid var(--pc-line);
    border-radius: 9px;
    background: var(--pc-soft);
    overflow: hidden;
  }
  .ruler-wrap { padding: 12px 12px 20px; }
  .ruler { position: relative; height: 38px; cursor: crosshair; touch-action: none; user-select: none; }
  .ruler .bar {
    position: absolute;
    inset: 0;
    border-radius: 7px;
    overflow: hidden;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent);
  }
  .track { position: absolute; inset: 0 10px; }
  .track gpc-scale-strip { border-radius: 0; }
  .bar::before, .bar::after { content: ''; position: absolute; width: 10px; inset-block: 0; }
  .bar::before { left: 0; background: var(--first); }
  .bar::after { right: 0; background: var(--last); }
  .handle {
    position: absolute;
    z-index: 1;
    top: 50%;
    width: 24px;
    height: 100%;
    border: 0;
    min-height: 0;
    transform: translate(-50%, -50%);
    padding: 0;
    background: transparent;
    cursor: ew-resize;
    touch-action: none;
  }
  .handle[aria-readonly='true'] { cursor: pointer; }
  .handle:hover:enabled, .handle:focus-visible { background: transparent; outline: 0; }
  .handle[data-selected] { z-index: 2; }
  .pin {
    display: block;
    margin: auto;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid #fff;
    box-shadow: 0 1px 3px #0006, 0 0 0 1px #0004;
    overflow: hidden;
    transition: transform 100ms ease;
  }
  .handle[aria-readonly='true'] .pin { width: 13px; height: 13px; border-radius: 4px; }
  .pin i { display: block; height: 100%; }
  .handle[data-selected] .pin {
    transform: scale(1.18);
    box-shadow: 0 0 0 2px var(--pc-bg), 0 0 0 3.5px var(--pc-accent), 0 2px 5px #0005;
  }
  .handle:focus-visible .pin { outline: 2px solid #fff; outline-offset: 3px; }
  .reading {
    position: absolute;
    z-index: 2;
    top: calc(100% + 3px);
    transform: translateX(-50%);
    font: 500 10px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
    font-variant-numeric: tabular-nums;
    color: var(--pc-muted);
    white-space: nowrap;
    pointer-events: none;
  }

  .ruler-tools {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 4px 6px;
    border-top: 1px solid var(--pc-line);
    background: var(--pc-bg);
  }
  .ruler-tools > div { display: flex; align-items: center; gap: 2px; }
  .ruler-tools .icon { width: 26px; height: 26px; border-radius: 5px; }
  .ruler-tools .icon svg { width: 15px; height: 15px; }
  .ruler-tools .danger:hover:enabled { color: var(--pc-error); }
  .step-counter {
    min-width: 34px;
    padding: 0 3px;
    text-align: center;
    font: 500 11px/1 ui-monospace, SFMono-Regular, Consolas, monospace;
    font-variant-numeric: tabular-nums;
    color: var(--pc-muted);
  }
  .divider { width: 1px; height: 14px; margin: 0 3px; background: var(--pc-line); }

  .stop-panel {
    display: grid;
    gap: 8px;
    padding: 9px 10px;
    border: 1px solid var(--pc-line);
    border-radius: 9px;
    background: var(--pc-soft);
  }
  .stop-top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
  }
  .pos-wrap {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--pc-muted);
    white-space: nowrap;
  }
  .endpoint-tag {
    display: inline-flex;
    align-items: center;
    height: 28px;
    padding: 0 9px;
    border: 1px dashed var(--pc-line);
    border-radius: 6px;
    background: var(--pc-bg);
    font: 500 11px/1 ui-monospace, SFMono-Regular, Consolas, monospace;
    color: var(--pc-muted);
  }
  .alpha-row { display: flex; align-items: center; gap: 8px; }
  .alpha-track {
    position: relative;
    flex: 1;
    min-width: 48px;
    height: 16px;
    display: flex;
    align-items: center;
  }
  .alpha-track::before,
  .alpha-track::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 10px;
    transform: translateY(-50%);
    border-radius: 999px;
    pointer-events: none;
  }
  .alpha-track::before {
    background: repeating-conic-gradient(#b6c5c0 0 25%, #eff4f2 0 50%) 0 0/8px 8px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 14%, transparent);
  }
  .alpha-track::after {
    background: linear-gradient(to right, transparent, var(--ink-color, var(--pc-accent)));
  }
  .alpha-track input[type='range'] {
    position: relative;
    z-index: 1;
    appearance: none;
    -webkit-appearance: none;
    width: 100%;
    height: 16px;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }
  .alpha-track input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--thumb, var(--pc-accent));
    border: 2px solid #fff;
    box-shadow: 0 1px 3px #0006, 0 0 0 1px #0003;
  }
  .alpha-track input[type='range']::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--thumb, var(--pc-accent));
    border: 2px solid #fff;
    box-shadow: 0 1px 3px #0006, 0 0 0 1px #0003;
  }
  .alpha-track input[type='range']:disabled { cursor: default; }

  .unit-pill {
    flex: none;
    display: flex;
    align-items: center;
    gap: 2px;
    width: 66px;
    height: 28px;
    padding: 0 7px;
    border: 1px solid var(--pc-line);
    border-radius: 6px;
    background: var(--pc-bg);
    color: var(--pc-muted);
  }
  .unit-pill:focus-within { border-color: var(--pc-accent); }
  .unit-pill:has([aria-invalid='true']) { border-color: var(--pc-error); }
  .unit-pill input {
    width: 100%;
    min-width: 0;
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--gpc-ink, var(--ink, inherit));
    text-align: right;
    font: 12px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
    appearance: textfield;
  }
  .unit-pill input:focus { outline: none; }
  .unit-pill input::-webkit-inner-spin-button { appearance: none; }
  .unit-pill span { flex: none; font-size: 11px; user-select: none; }
  .error { margin: 0; }

  footer {
    justify-content: space-between;
    padding: 8px 14px;
    background: var(--pc-soft);
  }
  .foot-hint { font-size: 11px; color: var(--pc-muted); }
  .foot-btns { display: flex; align-items: center; gap: 6px; margin-inline-start: auto; }
  footer button { min-height: 28px; padding: 3px 12px; font-size: 12px; }
  .cancel { border: 1px solid var(--pc-line); background: var(--pc-bg); }
  .apply { font-weight: 500; }

  @media (pointer: coarse) {
    .handle { width: 40px; }
    .ruler-tools .icon { width: 36px; height: 36px; }
    .unit-pill { min-height: 40px; }
    .unit-pill input { min-height: 0; font-size: 16px; }
  }
`];
