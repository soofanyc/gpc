export const cases = {
  ring: {
    group: 'range',
    name: '环形图 · 内外半径',
    host: '组件面板',
    subject: '出行方式结构',
    object: '环形图',
    title: '半径范围',
    note: '内半径须小于外半径。单独还原一端时，也会检查两端的关系。',
    keys: ['innerRadius', 'outerRadius'],
    labels: ['内半径', '外半径'],
    defaults: [40, 74],
    bounds: [
      [0, 99],
      [1, 100]
    ],
    unit: '%'
  },
  axis: {
    group: 'range',
    name: '数值轴 · 最小与最大',
    host: 'ECharts Canvas',
    subject: '月度订单',
    object: '订单数轴',
    title: '数值轴范围',
    note: '留空或还原后跟随原图。此例原图的轴范围为 0 至 100 件。',
    keys: ['min', 'max'],
    labels: ['最小值', '最大值'],
    defaults: [0, 100],
    bounds: [[], []],
    unit: '件'
  },
  zoom: {
    group: 'range',
    name: '缩放窗口 · 开始与结束',
    host: '组件面板',
    subject: '全年订单',
    object: '缩放窗口',
    title: '显示范围',
    note: '起止位置按整条横轴的百分比计算。开始位置须小于结束位置。',
    keys: ['start', 'end'],
    labels: ['开始位置', '结束位置'],
    defaults: [0, 100],
    bounds: [
      [0, 100],
      [0, 100]
    ],
    unit: '%'
  },
  constraint: {
    group: 'range',
    name: 'CSS 卡片 · 最小与最大宽度',
    host: 'HTML/CSS Canvas',
    subject: '路况摘要卡',
    object: '卡片宽度',
    title: '宽度约束',
    note: '卡片原宽为父容器的 60%。两端可以用不同单位，也可以填相同的长度来锁定宽度。',
    keys: ['minWidth', 'maxWidth'],
    labels: ['最小宽度', '最大宽度'],
    defaults: ['120px', '80%']
  },
  width: {
    group: 'mixed',
    name: 'CSS 卡片 · 宽度',
    host: 'HTML/CSS Canvas',
    subject: '路网运行简报',
    object: '卡片宽度',
    title: '卡片宽度',
    note: '可填 px、%、auto 或长度表达式。百分比相对于父容器宽度。',
    keys: ['width'],
    labels: ['宽度'],
    defaults: ['240px'],
    picks: ['240px', '60%', 'auto']
  },
  bar: {
    group: 'mixed',
    name: '柱形系列 · 柱宽',
    host: 'ECharts Canvas',
    subject: '月度订单',
    object: '订单数系列',
    title: '柱宽',
    note: '纯数字按像素处理，百分比相对于单个类目槽宽度。',
    keys: ['barWidth'],
    labels: ['柱宽'],
    defaults: [24],
    picks: ['24', '60', '60%']
  },
  smooth: {
    group: 'mixed',
    name: '折线系列 · 平滑度',
    host: 'ECharts Canvas',
    subject: '路网流量',
    object: '今日流量系列',
    title: '折线平滑度',
    note: '关闭和开启写入布尔值。指定系数写入 0 至 1 的数字。',
    keys: ['smooth'],
    labels: ['平滑度'],
    defaults: [false]
  },
  center: {
    group: 'position',
    name: '环形图 · 圆心坐标',
    host: '组件面板',
    subject: '出行方式结构',
    object: '环形图',
    title: '圆心坐标',
    note: '以绘图区左上角为原点。X 向右，Y 向下，分别按宽度和高度取百分比。',
    keys: ['centerX', 'centerY'],
    labels: ['水平 X', '垂直 Y'],
    defaults: [31, 53],
    bounds: [
      [0, 100],
      [0, 100]
    ],
    unit: '%'
  },
  align: {
    group: 'position',
    name: '图例 · 水平与垂直对齐',
    host: '组件面板',
    subject: '24 小时路网流量',
    object: '图例',
    title: '图例对齐',
    note: '水平和垂直方向分别设置。只还原水平方向时，垂直位置会保留。',
    keys: ['horizontal', 'vertical'],
    labels: ['水平方向', '垂直方向'],
    defaults: ['right', 'top']
  },
  stage: {
    group: 'position',
    name: 'CSS 卡片 · 舞台坐标',
    host: 'HTML/CSS Canvas',
    subject: '杭州交通大屏',
    object: '卡片位置',
    title: '卡片左上角',
    note: '以 1920 × 1080 舞台的左上角为原点，单位为舞台像素。卡片为 462 × 302 px。',
    keys: ['x', 'y'],
    labels: ['水平 X', '垂直 Y'],
    defaults: [32, 122],
    bounds: [[], []],
    unit: 'px'
  }
};
