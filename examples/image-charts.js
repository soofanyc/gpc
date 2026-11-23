import { init, use } from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  GridComponent,
  DatasetComponent,
  PolarComponent,
  MarkLineComponent,
  MarkPointComponent,
  TooltipComponent
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

use([
  BarChart,
  LineChart,
  GridComponent,
  DatasetComponent,
  PolarComponent,
  MarkLineComponent,
  MarkPointComponent,
  TooltipComponent,
  SVGRenderer
]);

export const drawings = [
  ['bar-basic', '基础柱状图'],
  ['bar-horizontal', '横向条形图'],
  ['bar-negative', '正负柱状图'],
  ['bar-stacked', '堆叠柱状图'],
  ['combo-dual', '柱线双轴'],
  ['line-area', '面积折线图'],
  ['line-mark', '标记线与标记点'],
  ['line-multi', '多系列折线'],
  ['line-step', '阶梯折线图'],
  ['polar-bar', '极坐标柱状'],
  ['stacked-percent-area', '百分比堆叠面积'],
  ['stacked-percent-bar', '百分比堆叠条形']
].map(([id, label]) => ({ id, label }));

const monthly = [
  [39, 19],
  [65, 39],
  [59, 26],
  [46, 21],
  [70, 32],
  [52, 39],
  [48, 28],
  [48, 39],
  [54, 29],
  [31, 43],
  [39, 51],
  [57, 24]
];
const months = monthly.map((_, i) => i + 1 + '月');
const names = ['门店收银', '商城支付'];
const colors = ['#86e6bc', '#e5bb78'];
const font = 'Inter, PingFang SC, Microsoft YaHei, system-ui, sans-serif';

function chartOption(id, mini, width, height) {
  const signed = id === 'bar-negative';
  const percent = id.startsWith('stacked-percent-');
  const horizontal = id === 'bar-horizontal' || id === 'stacked-percent-bar';
  const line = id.startsWith('line-') || id === 'stacked-percent-area';
  const labels = { show: !mini, color: '#c5d8d6', fontSize: 11, margin: 6, hideOverlap: true };
  const category = {
    type: 'category',
    data: months,
    inverse: horizontal,
    boundaryGap: !line,
    axisLabel: { ...labels, interval: (horizontal ? height < 225 : width < 460) ? 1 : 0 },
    axisLine: { show: !mini, lineStyle: { color: '#739993', opacity: 0.55 } },
    axisTick: { show: false }
  };
  const numeric = {
    type: 'value',
    min: signed ? undefined : 0,
    max: percent ? 100 : undefined,
    splitNumber: percent ? 2 : 3,
    axisLabel: { ...labels, formatter: percent ? '{value}%' : '{value}' },
    splitLine: { show: !mini, lineStyle: { color: '#739993', opacity: 0.28 } }
  };
  const series = names.map((name, i) => {
    const type = line || (id === 'combo-dual' && i === 1) ? 'line' : 'bar';
    const result = {
      id: 'channel-' + i,
      name,
      type,
      silent: mini,
      itemStyle: { color: colors[i] },
      data: monthly.map((pair) => (percent ? (pair[i] * 100) / (pair[0] + pair[1]) : pair[i]))
    };
    if (id === 'bar-stacked' || percent) result.stack = 'orders';
    if (type === 'bar') Object.assign(result, { barMaxWidth: mini ? 6 : 15, barGap: '15%' });
    else {
      Object.assign(result, {
        showSymbol: !mini,
        symbol: i ? 'emptyCircle' : 'circle',
        symbolSize: 4,
        lineStyle: { width: mini ? 1.6 : 2.5 }
      });
      if (id === 'line-step') result.step = 'middle';
      if (id === 'line-area' || percent) result.areaStyle = { opacity: percent ? 0.52 : 0.22 };
    }
    return result;
  });
  const option = {
    animation: false,
    color: colors,
    textStyle: { fontFamily: font, color: '#edf6f2' },
    grid: {
      top: mini ? 4 : 8,
      left: mini ? 3 : 4,
      right: mini ? 3 : 10,
      bottom: mini ? 3 : 5,
      containLabel: !mini
    },
    xAxis: horizontal ? numeric : category,
    yAxis: horizontal ? category : numeric,
    series,
    tooltip: {
      show: !mini,
      trigger: 'axis',
      confine: true,
      renderMode: 'richText',
      backgroundColor: '#153137',
      textStyle: { color: '#edf6f2', fontFamily: font },
      valueFormatter: (v) => (percent ? Number(v).toFixed(1) + '%' : v + ' 单')
    }
  };
  if (signed) {
    option.series = [
      {
        name: '门店减商城',
        type: 'bar',
        barMaxWidth: mini ? 7 : 18,
        silent: mini,
        data: monthly.map(([store, shop]) => ({
          value: store - shop,
          itemStyle: { color: colors[Number(store < shop)] }
        }))
      }
    ];
  } else if (id === 'combo-dual') {
    option.yAxis = [numeric, { ...numeric, position: 'right', splitLine: { show: false } }];
    series[1].yAxisIndex = 1;
  } else if (id === 'line-mark') {
    series[0].markLine = {
      symbol: 'none',
      silent: true,
      label: { show: false },
      lineStyle: { type: 'dashed' },
      data: [{ type: 'average' }]
    };
    series[0].markPoint = {
      symbol: 'circle',
      symbolSize: mini ? 4 : 9,
      silent: true,
      label: { show: false },
      data: [{ type: 'max' }]
    };
  } else if (id === 'polar-bar') {
    delete option.grid;
    delete option.xAxis;
    delete option.yAxis;
    option.polar = { radius: mini ? ['10%', '88%'] : ['10%', '76%'] };
    option.angleAxis = {
      type: 'category',
      data: months,
      axisLabel: { ...labels, margin: 3, interval: width < 460 ? 1 : 0 },
      axisLine: { show: !mini, lineStyle: { color: '#739993' } },
      axisTick: { show: false }
    };
    option.radiusAxis = {
      type: 'value',
      axisLabel: { show: false },
      axisLine: { show: false },
      splitLine: { show: !mini, lineStyle: { color: '#739993', opacity: 0.25 } }
    };
    for (const channel of series) {
      delete channel.barMaxWidth;
      Object.assign(channel, { coordinateSystem: 'polar', stack: 'orders', barWidth: '75%' });
    }
    option.tooltip.trigger = 'item';
  }
  return option;
}

class OrderChart extends HTMLElement {
  static observedAttributes = ['drawing'];
  observer = new ResizeObserver(() => this.paint());
  connectedCallback() {
    this.style.display = 'block';
    this.observer.observe(this);
    this.paint();
  }
  disconnectedCallback() {
    this.observer.disconnect();
    this.chart?.dispose();
    this.chart = null;
  }
  attributeChangedCallback() {
    if (this.isConnected) this.paint();
  }
  paint() {
    const id = this.getAttribute('drawing'),
      width = this.clientWidth,
      height = this.clientHeight;
    if (!id || !width || !height) return;
    const signature = [id, width, height].join('/');
    if (this.chart && this.signature === signature) return;
    this.signature = signature;
    if (!this.chart) this.chart = init(this, null, { renderer: 'svg', width, height });
    else this.chart.resize({ width, height });
    this.chart.setOption(chartOption(id, this.hasAttribute('mini'), width, height), { notMerge: true });
  }
}
customElements.define('order-chart', OrderChart);

export function chartThumbnail(item) {
  const element = document.createElement('order-chart');
  element.setAttribute('mini', '');
  element.setAttribute('drawing', item.id);
  element.style.background = '#16363d';
  return element;
}

/** Render the two series which consume the JSON example's shared dataset. */
export function drawOrders(host, source) {
  const chart = init(host, null, { renderer: 'svg' });
  const axisColor = getComputedStyle(host).color;
  chart.setOption({
    animation: false, grid: { left: 42, right: 26, top: 14, bottom: 28 },
    color: ['#449681', '#b77935'], tooltip: { trigger: 'axis' },
    dataset: { source }, xAxis: { type: 'category', axisLabel: { color: axisColor } },
    yAxis: { type: 'value', axisLabel: { color: axisColor } },
    series: ['bar', 'line'].map((type, i) => ({
      type, name: ['订单量', '订单趋势'][i], encode: { x: '月份', y: '订单' }, barMaxWidth: 40
    }))
  });
  return chart;
}
