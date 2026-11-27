/** Read-only starting library. The three ECharts palettes reproduce the ordered colors from 5.4.3. */
export const categoricalPresets = Object.freeze([
  {id:'traffic', label:'城市交通', colors:['#31877a','#567fb2','#dba354','#a07ba5','#cf7769','#899c61']},
  {id:'echarts', label:'ECharts 默认', colors:[
    '#5470c6','#91cc75','#fac858','#ee6666','#73c0de','#3ba272','#fc8452','#9a60b4','#ea7ccc'
  ]},
  {id:'vintage', label:'复古', colors:[
    '#d87c7c','#919e8b','#d7ab82','#6e7074','#61a0a8','#efa18d','#787464','#cc7e63','#724e58','#4b565b'
  ]},
  {id:'macarons', label:'马卡龙', colors:[
    '#2ec7c9','#b6a2de','#5ab1ef','#ffb980','#d87a80','#8d98b3','#e5cf0d','#97b552','#95706d','#dc69aa',
    '#07a2a4','#9a7fd1','#588dd5','#f5994e','#c05050','#59678c','#c9ab00','#7eb00a','#6f5553','#c14089'
  ]}
].map(({id,label,colors}) => Object.freeze({id,label,colors:Object.freeze(colors)})));

export const sameColors = (left, right) => Array.isArray(left) && Array.isArray(right) &&
  left.length === right.length && left.every((color,index) => color === right[index]);
