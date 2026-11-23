import '../dist/index.js';
import { assets, picture } from './image-assets.js';

const find = selector => document.querySelector(selector);
const groups = {search:{images:'图片资源库',table:'出行方式数据表'},text:{css:'当前层 CSS',request:'统计图行为参数'}};
const last = {search:'images',text:'css'};
const select = find('#example');
function show(id) {
  const group = id in groups.text ? 'text' : 'search';
  if (!(id in groups[group])) id = last[group];
  last[group] = id;
  for (const button of document.querySelectorAll('[data-group]')) {
    button.setAttribute('aria-pressed', String(button.dataset.group === group));
    button.onclick = () => { location.hash = last[button.dataset.group]; };
  }
  select.replaceChildren(...Object.entries(groups[group]).map(([value,label]) => new Option(label,value)));
  select.value = id;
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== id;
}
select.onchange = () => { location.hash = select.value; };
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1));

const imageSearch = find('#images gpc-search'), format = find('#format');
const figures = assets.map(item => {
  const figure = document.createElement('figure'), caption = document.createElement('figcaption');
  const filename = document.createElement('small');
  filename.textContent = item.path;
  caption.append(item.label, filename);
  figure.append(picture(item), caption); find('#pictures').append(figure);
  return figure;
});
function filterImages(value) {
  const term = value.trim().toLowerCase();
  let count = 0;
  assets.forEach((item,i) => {
    figures[i].hidden = !item.path.endsWith(format.value) || !figures[i].textContent.toLowerCase().includes(term);
    if (!figures[i].hidden) count++;
  });
  find('#image-count').textContent = count + ' / ' + assets.length + ' 张';
  find('#no-pictures').hidden = count > 0;
  imageSearch.config = {label:'搜索图片', placeholder:'搜索名称或文件路径', value, onChange:filterImages};
}
format.onchange = () => filterImages(imageSearch.config.value);
filterImages('');

const records = [['轨道交通',34.2],['地面公交',18.6],['私家车',26.4],['网约车',12.8],['骑行步行',8.0]];
const tbody = find('tbody'), search = find('#table gpc-search'), floor = find('#floor');
for (const [name,percentage] of records) {
  const row = tbody.insertRow(), box = document.createElement('input');
  box.type = 'checkbox'; box.setAttribute('aria-label','勾选' + name);
  row.insertCell().append(box); row.insertCell().textContent = name;
  row.insertCell().textContent = percentage.toFixed(1) + '%';
}
function filter(query) {
  Array.from(tbody.rows).forEach((row,i) => {
    row.hidden = records[i][1] < Number(floor.value) || !row.textContent.includes(query.trim());
  });
  search.config = {label:'搜索整表',placeholder:'搜索出行方式或占比',value:query,onChange:filter};
  find('#matched').textContent = '匹配 ' + tbody.querySelectorAll('tr:not([hidden])').length +
    ' / 5 行 · 已勾选 ' + tbody.querySelectorAll(':checked').length + ' 行';
}
floor.onchange = tbody.onchange = () => filter(search.config.value);
filter('');

let applied = 'linear-gradient(\n  135deg,\n  #173e46 0%,\n  #71a892 100%\n)';
function showCss(value, error = '') {
  find('#paint').style.backgroundImage = applied;
  const dirty = value !== applied;
  find('#css gpc-multiline').config = {
    label:'当前层 CSS', code:true, value, error, status:dirty ? '有草稿' : '已应用', onDraft:showCss,
    hint:'回车换行，点「应用到当前层」更新背景。',
    apply:{label:'应用到当前层',disabled:!dirty,run(raw) {
      // border-image-source accepts a single CSS image, so a comma inside a gradient is valid.
      if (!/^linear-gradient\(/i.test(raw.trim()) || !CSS.supports('border-image-source',raw)) {
        showCss(raw,'请输入一个有效的线性渐变。'); return;
      }
      applied = raw; showCss(applied);
    }},
    reset:{label:'放弃草稿',disabled:!dirty,run:() => showCss(applied)}
  };
}
showCss(applied);

const months = Array.from({length:12},(_,i) => (i + 1) + '月');
const sample = JSON.stringify({CATEGORY:'3月'},null,2);
let highlighted, result, lastRequest;
function showRequest(value, error = '') {
  find('#request gpc-multiline').config = {
    label:'请求参数 · JSON', code:true, value, error, status:value === lastRequest ? '已执行' : '待执行', onDraft:showRequest,
    apply:{label:'执行高亮分类',run(raw) {
      let args;
      try { args = JSON.parse(raw); } catch { showRequest(raw,'请求 JSON 格式错误。'); return; }
      if (typeof args?.CATEGORY !== 'string' || Object.keys(args).length !== 1) {
        showRequest(raw,'请提供文本字段 CATEGORY，例如 {"CATEGORY":"3月"}。'); return;
      }
      result = months.includes(args.CATEGORY);
      if (result) highlighted = args.CATEGORY;
      lastRequest = raw; showRequest(raw);
    }},
    reset:{label:'恢复样例',disabled:value === sample,run:() => showRequest(sample)}
  };
  find('#result').textContent = result === undefined ? '尚未执行' : '返回 ' + result + ' · 当前高亮 ' + (highlighted || '无');
  find('#months').replaceChildren(...months.map(name => {
    const item = document.createElement(name === highlighted ? 'strong' : 'span');
    item.textContent = name; return item;
  }));
}
showRequest(sample);
