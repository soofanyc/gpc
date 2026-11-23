/** Categorical color sequences available in the ECharts workbench and shared examples. */
export const categoricalPresets = [
  {
    id: 'coast',
    label: '青绿与琥珀',
    colors: ['#35877e', '#ad690e', '#6783bb', '#aa77a4', '#81a14f', '#ae7064']
  },
  {
    id: 'iris',
    label: '靛蓝与紫藤',
    colors: ['#566db1', '#9961a9', '#34847b', '#b47933', '#799747', '#b56b79']
  },
  {
    id: 'orchard',
    label: '草绿与蓝',
    colors: ['#718c3f', '#427ead', '#ae7041', '#956c98', '#388a78', '#a65b6e']
  }
];
/** Ordered low-to-high ramps. Hosts can supply their own presets. */
export const continuousPresets = [
  { id: 'teal', label: '浅青 → 深青', colors: ['#edf6f1', '#99cfbc', '#286f62'] },
  { id: 'blue', label: '浅蓝 → 靛蓝', colors: ['#eef2fc', '#a6b9e4', '#475799'] },
  { id: 'amber', label: '浅黄 → 琥珀', colors: ['#faf2d9', '#e5bb72', '#9f651d'] }
];
