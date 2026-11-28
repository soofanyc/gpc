import { svg } from 'lit';

const paths = {
  more:svg`<g fill="currentColor" stroke="none"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></g>`,
  check:svg`<path d="m4 10 4 4 8-9"/>`,
  add:svg`<path d="M4 10h12M10 4v12"/>`,
  minus:svg`<path d="M4 10h12"/>`,
  down:svg`<path d="m5 8 5 5 5-5"/>`,
  left:svg`<path d="M16 10H4m5-5-5 5 5 5"/>`,
  right:svg`<path d="M4 10h12m-5-5 5 5-5 5"/>`,
  reverse:svg`<path d="M3 6h14l-4-4M17 14H3l4 4"/>`,
  edit:svg`<path d="m4 12 8.5-8.5a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 16l-5 1z"/>`
};

export const icon = key => svg`<svg viewBox="0 0 20 20" aria-hidden="true">${paths[key]}</svg>`;
