import { svg } from 'lit';

const paths = {
  more:svg`<g fill="currentColor" stroke="none"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></g>`,
  check:svg`<path d="m4 10 4 4 8-9"/>`,
  add:svg`<path d="M4 10h12M10 4v12"/>`,
  minus:svg`<path d="M4 10h12"/>`,
  down:svg`<path d="m5 8 5 5 5-5"/>`,
  left:svg`<path d="M12.5 5 7.5 10l5 5"/>`,
  right:svg`<path d="M7.5 5 12.5 10l-5 5"/>`,
  reverse:svg`<path d="M3.5 6.5h12l-2.5-2.5M16.5 13.5h-12l2.5 2.5"/>`,
  edit:svg`<path d="m13 3.5 3.5 3.5-9.5 9.5L3.5 17l.5-3.5 9-10Z"/>`,
  copy:svg`<rect x="7" y="7" width="9" height="9" rx="1.5"/><path d="M13 7V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v6.5A1.5 1.5 0 0 0 5 13h2"/>`,
  trash:svg`<path d="M4 5.5h12M7.5 5.5V4h5v1.5M6 5.5l.8 10.5h6.4L14 5.5"/>`,
  reset:svg`<path d="M4 8h5.5V2.5M4.2 7.8a6.2 6.2 0 1 1 1.4 7"/>`,
  organize:svg`<path d="M3 5.5h14M3 10h14M3 14.5h14"/><circle cx="7" cy="5.5" r="1.6" fill="var(--pc-bg)"/><circle cx="13" cy="10" r="1.6" fill="var(--pc-bg)"/><circle cx="8.5" cy="14.5" r="1.6" fill="var(--pc-bg)"/>`,
  bookmark:svg`<path d="M5.5 3.5h9a1 1 0 0 1 1 1v12L10 13l-5.5 3.5v-12a1 1 0 0 1 1-1Z"/>`,
  close:svg`<path d="M5 5l10 10M15 5 5 15"/>`
};

export const icon = key => svg`<svg viewBox="0 0 20 20" aria-hidden="true">${paths[key]}</svg>`;
