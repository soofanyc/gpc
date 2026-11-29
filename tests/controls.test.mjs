import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

let browser, server, url;

async function setPaletteAlpha(editor, index, value) {
  const label='第 '+index+' 色';
  await editor.getByRole('button',{name:label+'取色',exact:true}).click();
  const picker=editor.getByRole('dialog',{name:label+'取色器',exact:true});
  await picker.getByRole('spinbutton',{name:'不透明度数值'}).fill(value);
  await picker.getByRole('button',{name:'完成',exact:true}).click();
}
test('分类调色板从多套预置中点选一套，立刻换色并在重开后保留', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(3000);
    await page.goto(url + '/examples/index.html#palette-picker');
    const picker = page.locator('gpc-color-palette-picker');
    const button = name => picker.getByRole('button',{name,exact:true});
    const current = async () => JSON.parse(await page.locator('#current').textContent()).color;
    assert.equal(await picker.getByRole('button',{name:/^第 \d+ 色取色$/}).count(),6);
    const original = await current();
    assert.equal(await button('换一套配色，当前城市交通').innerText(),'城市交通');
    const slot = picker.getByRole('button',{name:'第 3 色取色'});
    await slot.click();
    const ink = picker.getByRole('textbox',{name:'取色器色值'});
    await ink.fill('#124578');
    await ink.press('Escape');
    assert.deepEqual(await current(),original);
    await slot.click();
    await ink.fill('#124578'); await button('完成').click();
    assert.deepEqual(await current(),original.with(2,'#124578'));
    assert.ok(await button('存为预设').isVisible());
    await button('换一套配色，当前自定义').click();
    const list = picker.getByRole('list',{name:'调色板列表'});
    assert.equal(await list.getByRole('button',{name:/^使用/}).count(),4);
    assert.equal(await picker.getByRole('button',{name:'删除'}).count(),0);
    await button('使用复古').click();
    assert.ok(await list.isHidden());
    assert.equal((await current())[0],'#d87c7c');
    assert.equal((await current()).length,10);
    assert.equal(await picker.getByRole('button',{name:/^第 \d+ 色取色$/}).count(),7);
    await picker.getByRole('button',{name:'展开其余 3 色'}).click();
    assert.equal(await picker.getByRole('button',{name:/^第 \d+ 色取色$/}).count(),10);
    await button('收起色块').click();
    assert.equal(await picker.getByRole('button',{name:/^第 \d+ 色取色$/}).count(),7);
    await button('换一套配色，当前复古').click();
    await button('使用ECharts 默认').click();
    const colors = await current();
    assert.equal(colors.length,9);
    assert.deepEqual(colors.slice(0,3),['#5470c6','#91cc75','#fac858']);
    await page.reload();
    await button('换一套配色，当前ECharts 默认').click();
    assert.deepEqual(await current(),colors);
    assert.equal(await button('使用ECharts 默认').getAttribute('aria-pressed'),'true');
  } finally { await page.close(); }
});

test('编辑和删除库里的调色板只改列表，点选时才替换图上配色', async () => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    page.setDefaultTimeout(2500);
    await page.goto(url + '/examples/index.html#palette-picker');
    const picker = page.locator('gpc-color-palette-picker');
    const button = name => picker.getByRole('button',{name,exact:true});
    const current = async () => JSON.parse(await page.locator('#current').textContent()).color;
    const applied = await current();
    await picker.getByRole('button',{name:/^换一套配色，当前/}).click();
    await button('新建预设').click();
    const name = picker.getByRole('textbox',{name:'调色板名称'});
    await name.fill('城市交通');
    assert.ok(await button('保存预设').isDisabled());
    assert.match(await picker.getByRole('alert').innerText(),/同名/);
    await name.fill(' 早高峰 ');
    await button('第 2 色，'+applied[1]).click();
    await setPaletteAlpha(picker.locator('gpc-color-palette-editor'),2,'37.5');
    await button('添加颜色').click();
    await button('保存预设').click();
    assert.deepEqual(await current(),applied);
    await button('使用早高峰').click();
    const chosen = await current();
    assert.deepEqual(chosen.slice(1,3),['rgba(86, 127, 178, 0.375)','rgba(86, 127, 178, 0.375)']);
    await picker.getByRole('button',{name:/^换一套配色，当前/}).click();
    await button('使用早高峰').hover();
    await button('编辑早高峰').click();
    await setPaletteAlpha(picker.locator('gpc-color-palette-editor'),1,'60'); await button('保存预设').click();
    assert.deepEqual(await current(),chosen);
    assert.equal(await button('使用早高峰').getAttribute('aria-pressed'),'false');
    await button('使用早高峰').hover();
    await button('删除早高峰').click();
    assert.equal(await button('使用早高峰').count(),0);
    await button('撤销删除').click(); assert.ok(await button('使用早高峰').isVisible());
    await page.reload();
    assert.deepEqual(await current(),chosen);
    await picker.getByRole('button',{name:/^换一套配色，当前/}).click(); await button('新建预设').click();
    await button('保存预设').click();
    assert.ok(await button('使用新预设').isVisible());
    assert.equal(await picker.locator('gpc-color-palette-editor').getByRole('dialog').count(),0);
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }
});

test('分类调色板保存名称与有序颜色，取消预览和刷新均保留已存配色', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(2500);
    await page.goto(url + '/examples/index.html#palette');
    const control = page.locator('gpc-color-palette-editor');
    const entry = control.getByRole('button', {name:/^编辑调色板/});
    const button = name => control.getByRole('button', {name,exact:true});
    const initial = await page.locator('#current').textContent();
    await entry.click();
    const name = control.getByRole('textbox', {name:'调色板名称'});
    const position = control.getByRole('spinbutton', {name:'排列序号'});
    const edit = async () => {
      await name.fill(' 早高峰 ');
      await button('第 2 色，#567fb2').click();
      await setPaletteAlpha(control,2,'37.5');
      await button('更多操作').click();
      await position.fill('0');
      assert.ok(await button('保存').isDisabled());
      await position.press('Escape');
      assert.equal(await position.inputValue(),'2');
      assert.ok(await button('保存').isEnabled());
      await position.fill('4'); await position.press('Enter');
      await button('添加颜色').click();
    };
    await edit();
    const expected = ['#31877a','#dba354','#a07ba5','rgba(86, 127, 178, 0.375)','rgba(86, 127, 178, 0.375)','#cf7769','#899c61'];
    assert.deepEqual(JSON.parse(await page.locator('#current').textContent()).color,expected);
    assert.equal(await control.evaluate(el => el.config.value.length),6);
    await button('取消').click();
    assert.equal(await page.locator('#current').textContent(),initial);
    await entry.click();
    assert.equal(await name.inputValue(),'城市交通');
    await edit();
    await button('保存').click();
    await page.reload(); await entry.click();
    assert.equal(await name.inputValue(),'早高峰');
    assert.deepEqual(await control.evaluate(el => el.config.value),expected);
    await button('第 5 色，' + expected[4]).click();
    await button('第 5 色取色').click();
    const color = control.getByRole('dialog',{name:'第 5 色取色器'});
    await color.getByRole('button',{name:'使用 #31877a',exact:true}).click();
    await color.getByRole('button',{name:'完成',exact:true}).click();
    assert.deepEqual(JSON.parse(await page.locator('#current').textContent()).color,
      expected.with(4,'rgba(49, 135, 122, 0.375)'));
  } finally { await page.close(); }
});

test('分类色块支持拖动撤销和键盘换序，切换实例时撤回原预览', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/index.html#palette');
    const editor = page.locator('gpc-color-palette-editor');
    const open = () => editor.getByRole('button', {name:/^编辑调色板/}).click();
    const button = name => editor.getByRole('button', {name,exact:true});
    const slots = editor.getByRole('group',{name:'有序色块'}).getByRole('button');
    const original = await editor.evaluate(el => el.config.value);
    const preview = async () => JSON.parse(await page.locator('#current').textContent()).color;
    await open();
    const from = await slots.nth(1).boundingBox(), to = await slots.nth(3).boundingBox();
    await page.mouse.move(from.x + from.width / 2,from.y + 14);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2,to.y + 14,{steps:8});
    assert.equal((await preview())[3],original[1]);
    await page.keyboard.press('Escape'); await page.mouse.up();
    assert.deepEqual(await preview(),original);
    assert.ok(await editor.getByRole('dialog').isVisible());
    await slots.nth(1).press('Alt+Home');
    assert.equal((await preview())[0],original[1]);
    await button('反转颜色顺序').click();
    assert.equal((await preview()).at(-1),original[1]);
    await button('更多操作').click(); await button('还原本次修改').click();
    assert.deepEqual(await preview(),original);
    await slots.nth(1).press('Alt+End');
    await editor.evaluate(el => {
      el.config = {scope:'右侧',value:['#ABC'],onChange:() => {throw Error('旧草稿误提交');}};
    });
    await editor.getByRole('dialog').waitFor({state:'hidden'});
    assert.deepEqual(await preview(),original);
    await open();
    assert.equal(await slots.count(),1);
    assert.ok(await button('移除所选颜色').isDisabled());
    await button('应用').click();
    assert.deepEqual(await editor.evaluate(el=>el.config.value),['#ABC']);
  } finally { await page.close(); }
});

test('有序颜色按位置编辑重复色，移动和删除保留所选颜色', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/index.html');
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-color-list');
      const list = document.createElement('gpc-color-list');
      list.config = {label:'调色盘',value:['#334455','#334455','#778899'],
        onChange:value => {list.config = {...list.config,value};}};
      document.body.replaceChildren(list);
    });
    const list = page.locator('gpc-color-list');
    const button = name => list.getByRole('button',{name,exact:true});
    const colors = () => list.evaluate(el=>el.config.value);
    await button('选择第 2 个颜色').click();
    const input = list.getByRole('textbox',{name:'第 2 个颜色'});
    await input.fill('#2864dc'); await input.press('Enter');
    await button('上移').click();
    assert.deepEqual(await colors(),['#2864dc','#334455','#778899']);
    await button('添加颜色').click();
    assert.deepEqual(await colors(),['#2864dc','#334455','#778899','#2864dc']);
    await button('上移').click(); await button('移除颜色').click();
    assert.deepEqual(await colors(),['#2864dc','#334455','#778899']);
    await button('移除颜色').click(); await button('移除颜色').click();
    assert.deepEqual(await colors(),['#2864dc']);
    assert.ok(await button('移除颜色').isDisabled());
  } finally {await page.close();}
});

test('共享色带选择器分别提交色带库和所选副本，重开后可继续管理', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(3000);
    await page.goto(url + '/examples/index.html#ramp-picker');
    const picker = page.locator('gpc-color-ramp-picker');
    const button = name => picker.getByRole('button', {name, exact:true});
    const read = () => picker.evaluate(el => ({palettes:el.config.palettes, value:el.config.value}));
    const manage = async (label, action) => {
      await button('使用' + label).hover();
      await button(action + label).click();
    };
    const name = picker.getByRole('textbox', {name:'色带名称'});
    const initial = await read();
    await button('色带 青橙').click();
    await button('新建色带').click();
    const create = picker.getByRole('dialog',{name:'新建色带'});
    const newName = create.getByRole('textbox',{name:'色带名称'});
    assert.equal(await newName.inputValue(),'新色带');
    await newName.fill('临时');
    await create.getByRole('button',{name:'添加色标'}).click();
    await page.keyboard.press('Escape');
    assert.deepEqual(await read(),initial);
    await manage('青橙', '编辑');
    const dialog = picker.getByRole('dialog', {name:'青橙'});
    await dialog.getByRole('spinbutton', {name:'色标位置'}).fill('37.125');
    await dialog.getByRole('spinbutton', {name:'色标不透明度'}).fill('52.5');
    await dialog.getByRole('button', {name:'保存',exact:true}).click();
    const edited = await read();
    assert.deepEqual(edited.value, initial.value);
    assert.deepEqual(edited.palettes[0].stops[2], {offset:.37125, color:'rgba(194, 223, 145, 0.525)'});
    assert.equal(await button('使用青橙').getAttribute('aria-pressed'),'false');
    await manage('青橙','复制');
    await manage('青橙 副本','编辑');
    await name.fill('海洋蓝');
    assert.ok(await button('保存').isDisabled());
    assert.match(await picker.getByRole('alert').innerText(),/同名/);
    await name.fill('自选');
    await button('保存').click();
    await button('使用自选').click();
    const selected = await read();
    assert.deepEqual(selected.value.stops, edited.palettes[0].stops);
    assert.notEqual(selected.value.id, edited.palettes[0].id);
    await page.reload();
    await button('色带 自选').click();
    await manage('自选','删除');
    assert.deepEqual((await read()).value,selected.value);
    assert.equal(await button('使用自选').count(),0);
    await button('撤销删除').click();
    assert.equal(await button('使用自选').count(),1);
    await manage('自选','删除');
    assert.equal(await button('使用自选').count(),0);
    await button('新建色带').click();
    await newName.fill(' ');
    assert.ok(await button('创建').isDisabled());
    await newName.fill(' 晨光 ');
    await create.getByRole('spinbutton',{name:'色标不透明度'}).fill('37.5');
    assert.equal((await read()).palettes.length,edited.palettes.length);
    await button('创建').click();
    assert.deepEqual((await read()).value,selected.value);
    await button('使用晨光').click();
    assert.deepEqual((await read()).value.stops, [{offset:0,color:'rgba(241, 243, 242, 0.375)'},{offset:1,color:'#36443e'}]);
    assert.deepEqual((await read()).palettes[0], edited.palettes[0]);
    await button('色带 晨光').click();
    await button('新建色带').click();
    await button('创建').click();
    assert.equal((await read()).palettes.at(-1).label,'新色带');
  } finally { await page.close(); }
});
test('共享色带选择器保留无关更新，切换宿主或替换正在编辑的色带时撤回草稿', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(3000);
    await page.goto(url + '/examples/index.html#ramp-picker');
    const picker = page.locator('gpc-color-ramp-picker');
    const edit = async () => {
      await picker.getByRole('button',{name:'色带 青橙',exact:true}).click();
      await picker.getByRole('button',{name:'使用海洋蓝',exact:true}).hover();
      await picker.getByRole('button',{name:'编辑海洋蓝',exact:true}).click();
    };
    await edit();
    const alpha = picker.getByRole('spinbutton',{name:'色标不透明度'});
    await alpha.fill('47.5');
    await picker.evaluate(el => {
      window.libraryWrites = 0;
      const palettes = structuredClone(el.config.palettes);
      palettes.at(-1).label = '新名称';
      el.config = {...el.config, palettes, onPalettesChange(next) {
        window.libraryWrites++;
        el.config = {...el.config, palettes:next};
      }};
    });
    assert.equal(await alpha.inputValue(),'47.5');
    await picker.getByRole('button',{name:'保存',exact:true}).click();
    assert.equal(await picker.getByRole('button',{name:'使用新名称',exact:true}).count(),1);
    await picker.getByRole('button',{name:'使用海洋蓝',exact:true}).hover();
    await picker.getByRole('button',{name:'编辑海洋蓝',exact:true}).click();
    await alpha.fill('62.5');
    await picker.evaluate(el => { el.config = {...el.config,scope:'另一实例'}; });
    assert.ok(await picker.getByRole('dialog').isHidden());
    await edit();
    await alpha.fill('80');
    await picker.evaluate(el => {
      const palettes = structuredClone(el.config.palettes);
      palettes[1].stops[2].color = '#123456';
      el.config = {...el.config, palettes};
    });
    assert.ok(await picker.getByRole('dialog').isHidden());
    assert.equal(await page.evaluate(() => window.libraryWrites),1);
  } finally { await page.close(); }
});
test('色带弹窗一起保存名称与有序色标，取消保留原值', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(2800);
    await page.goto(url + '/examples/index.html#ramp');
    const open = page.getByRole('button', {name:/^编辑(晚高峰|夜班)$/});
    const dialog = page.getByRole('dialog', {name:/^(晚高峰|夜班)$/});
    const action = name => dialog.getByRole('button', {name,exact:true});
    const position = dialog.getByRole('spinbutton', {name:'色标位置'});
    const alpha = dialog.getByRole('spinbutton', {name:'色标不透明度'});
    const value = () => page.locator('gpc-color-ramp-editor').evaluate(el => el.config.value);
    await open.click();
    const before = await value();
    await action('色标颜色取色').click();
    const picker = page.getByRole('dialog', {name:'色标颜色取色器'});
    await picker.getByRole('tab', {name:/^(主题|预设)$/}).click();
    await picker.getByRole('button', {name:'使用 #6783bb'}).click();
    await page.keyboard.press('Escape');
    assert.ok(await picker.isHidden());
    assert.ok(await dialog.isVisible());
    await position.fill('37.125');
    await alpha.fill('52.5');
    await action('添加色标').click();
    assert.deepEqual(await value(), before);
    await action('取消').click();
    await open.click();
    assert.equal(await position.inputValue(), '50');
    await dialog.getByRole('textbox',{name:'色带名称'}).fill('夜班');
    await position.fill('37.125');
    await alpha.fill('52.5');
    await action('保存').click();
    await page.reload();
    assert.equal(await page.getByRole('button',{name:'编辑夜班',exact:true}).count(),1);
    assert.deepEqual((await value())[1], {offset:.37125,color:'rgba(172, 128, 177, 0.525)'});
    await open.click();
    await position.fill('100');
    assert.ok(await action('保存').isDisabled());
    await position.fill('45');
    await action('反转色带').click();
    assert.equal(await position.inputValue(), '55');
    await page.keyboard.press('Escape');
    assert.ok(await dialog.isHidden());
    assert.equal((await value())[1].offset, .37125);
  } finally { await page.close(); }
});
test('色带编辑在宿主重载或卸载时撤回当前对象的预览', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(2800);
    await page.goto(url + '/examples/index.html#ramp');
    const editor = page.locator('gpc-color-ramp-editor');
    await editor.evaluate(el => {
      const value = [{offset:0,color:'rgba(255,0,0,0)'},{offset:1,color:'#0000ff'}];
      window.rampWrites = [];
      window.rampPreviews = {};
      window.bindRamp = (scope, stops) => {
        el.config = {label:scope, scope, value:stops, allowOpacity:false,
          onPreview:draft => { window.rampPreviews[scope] = draft ?? null; },
          onChange:next => window.rampWrites.push({scope,next})};
      };
      window.bindRamp('左图', value);
    });
    await editor.getByRole('button',{name:'编辑左图'}).click();
    const add = editor.getByRole('button',{name:'添加色标'});
    await add.click();
    assert.deepEqual(await page.evaluate(() => window.rampPreviews['左图'][1]),
      {offset:.5,color:'rgba(0, 0, 255, 0.5)'});
    assert.ok(await editor.getByRole('spinbutton',{name:'色标不透明度'}).isHidden());
    const pos = editor.getByRole('spinbutton',{name:'色标位置'});
    await pos.fill('38.25');
    await editor.evaluate(el => window.bindRamp('左图', structuredClone(el.config.value)));
    assert.equal(await pos.inputValue(), '38.25');
    assert.ok(await pos.evaluate(el => el.matches(':focus')));
    await editor.evaluate(el => window.bindRamp('右图', el.config.value));
    assert.ok(await editor.getByRole('dialog').isHidden());
    assert.equal(await page.evaluate(() => window.rampPreviews['左图']), null);
    await editor.getByRole('button',{name:'编辑右图'}).click();
    await add.click();
    await editor.evaluate(el => window.bindRamp('右图', [{offset:0,color:'#fff'},{offset:1,color:'#000'}]));
    assert.ok(await editor.getByRole('dialog').isHidden());
    await editor.getByRole('button',{name:'编辑右图'}).click();
    await add.click();
    await editor.evaluate(el => el.remove());
    assert.equal(await page.evaluate(() => window.rampPreviews['右图']), null);
    assert.deepEqual(await page.evaluate(() => window.rampWrites), []);
  } finally { await page.close(); }
});
test('多行 CSS 的草稿在显式应用后才改变背景，非法输入可以放弃', async () => {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(2500);
    await page.goto(url + '/examples/text-entry.html#css');
    const input = page.getByRole('textbox', { name:'当前层 CSS' });
    const painted = () => page.locator('#paint').evaluate(el => getComputedStyle(el).backgroundImage);
    const previous = await painted();
    await input.fill('linear-gradient(74deg,\n #123456, #ffffff)');
    await input.press('End'); await input.press('Enter'); await input.press('Tab');
    assert.equal(await painted(), previous);
    await page.getByRole('button', { name:'应用到当前层' }).click();
    assert.match(await painted(), /74deg/);
    await input.fill('linear-gradient(');
    await page.getByRole('button', { name:'应用到当前层' }).click();
    assert.ok(await page.getByRole('alert').isVisible());
    assert.match(await painted(), /74deg/);
    await page.getByRole('button', { name:'放弃草稿' }).click();
    assert.match(await input.inputValue(), /74deg/);
  } finally { await page.close(); }
});
test('单色标渐变可原样打开、改色和增删第二枚色标', async () => {
  const page=await browser.newPage();
  try {
    await page.goto(url+'/examples/inputs.html');
    const original={type:'linear',x:0,y:0,x2:1,y2:0,colorStops:[{offset:.375,color:'#123456'}]};
    await page.evaluate(baseColor=>{
      const field=document.createElement('gpc-fill');
      field.config={baseColor,value:{},onChange:value=>{field.config={...field.config,value};}};
      document.body.replaceChildren(field);
    },original);
    const fill=page.locator('gpc-fill');
    const button=name=>fill.getByRole('button',{name,exact:true});
    await button('编辑填充颜色').click();
    const color=fill.getByRole('textbox',{name:'所选色标'});
    await color.waitFor({timeout:2000});
    assert.deepEqual(await fill.evaluate(el=>el.config.value),{});
    assert.ok(await button('删除选中色标').isDisabled());
    await color.fill('#4588aa');await color.press('Enter');
    await button('应用').click();
    const gradient=()=>fill.evaluate(el=>el.config.value.paint.gradient);
    const one={...original,colorStops:[{offset:.375,color:'#4588aa'}]};
    assert.deepEqual(await gradient(),one);
    await button('添加色标').click();await button('应用').click();
    assert.deepEqual((await gradient()).colorStops,[...one.colorStops,{offset:1,color:'#4588aa'}]);
    await button('删除选中色标').click();await button('应用').click();
    assert.deepEqual(await gradient(),one);
  } finally {await page.close();}
});

test('组合填充预览保留径向几何，支持取消和无效输入恢复', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inspector.html');
    await page.evaluate(async () => {
      await import('/dist/index.js');
      const field = document.createElement('gpc-fill');
      document.body.replaceChildren(field);
      field.config = {
        compact:true, baseColor:{type:'radial', x:.4, y:.6, r:.75, colorStops:[
          {offset:.1,color:'rgba(30, 80, 100, 0.375)'}, {offset:1,color:'#ffffff'}
        ]}, value:{}, onPreview:value => { window.previewed = value; },
        onChange:value => { field.config = {...field.config,value}; }
      };
    });
    const fill = page.locator('gpc-fill');
    const action = name => fill.getByRole('button', {name,exact:true});
    assert.equal(await action('应用').isVisible(),false);
    assert.match(await action('编辑填充颜色').innerText(),/径向渐变/);
    await action('编辑填充颜色').click();
    await fill.getByRole('textbox',{name:'所选色标'}).fill('#ff3322');
    await fill.getByRole('textbox',{name:'所选色标'}).press('Enter');
    assert.deepEqual(await page.evaluate(() => window.previewed.paint.gradient), {
      type:'radial',x:.4,y:.6,r:.75,colorStops:[{offset:.1,color:'rgba(255, 51, 34, 0.375)'},{offset:1,color:'#ffffff'}]
    });
    const opacity = fill.getByRole('spinbutton',{name:'整体不透明度',exact:true});
    await opacity.fill('120'); await opacity.press('Enter');
    assert.ok(await action('应用').isDisabled());
    await action('取消').click();
    assert.equal(await opacity.inputValue(),'100');
    assert.deepEqual(await fill.evaluate(el => el.config.value), {});
    assert.equal(await page.evaluate(() => window.previewed), undefined);
    assert.equal(await fill.getByRole('spinbutton',{name:'色标不透明度',exact:true}).inputValue(),'37.5');
    const radius = fill.getByRole('spinbutton', {name:'半径',exact:true});
    await radius.fill('62.5', {timeout:2500}); await radius.press('Enter');
    assert.equal(await page.evaluate(() => window.previewed.paint.gradient.r), .625);
    await action('编辑填充颜色').click();
    assert.equal(await page.evaluate(() => window.previewed),undefined);
    assert.ok(await action('编辑填充颜色').evaluate(b=>b.matches(':focus')));
    await action('编辑填充颜色').click();
    assert.equal(await radius.inputValue(),'75');
    await fill.getByLabel('渐变类型').selectOption('linear');
    const handle = fill.getByRole('slider',{name:'调整渐变方向'});
    await handle.press('ArrowRight');
    const angle = fill.getByLabel('渐变角度');
    await angle.fill('45'); await angle.press('Enter');
    await action('应用').click();
    const saved = await fill.evaluate(el => el.config.value.paint.gradient);
    assert.equal(saved.type,'linear');
    assert.ok(Math.abs((saved.x2-saved.x)-(saved.y-saved.y2)) < 1e-9);
    assert.equal(saved.colorStops[0].color, 'rgba(30, 80, 100, 0.375)');
  } finally { await page.close(); }
});

test('撤回一次取色保留继承填充和已经设置的不透明度', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inputs.html');
    const fill = page.locator('gpc-fill');
    for (const gradient of [false, true]) {
      for (const immediate of [false, true]) {
        await page.evaluate(async ({gradient, immediate}) => {
          await import('/dist/index.js');
          const el = document.createElement('gpc-fill');
          document.body.replaceChildren(el);
          const baseColor = gradient ? {type:'linear',x:0,y:0,x2:1,y2:0,
            colorStops:[{offset:0,color:'rgba(31, 74, 103, 0.375)'},{offset:1,color:'#33aaaa'}]} : '#112233';
          el.config = {label:'填充', baseColor, immediate, value:{opacity:37.5},
            onChange:value => { el.config = {...el.config,value}; }};
        }, {gradient, immediate});
        await fill.getByRole('button', {name:'编辑填充'}).click();
        await fill.getByRole('button', {name:gradient ? '所选色标取色' : '纯色颜色取色'}).click();
        const raw = fill.getByRole('textbox', {name:'取色器色值'});
        await raw.fill('#6783bb'); await raw.press('Enter');
        await raw.press('Escape');
        assert.deepEqual(await fill.evaluate(el => el.config.value), {opacity:37.5});
        if (!immediate) assert.ok(await fill.getByRole('button',{name:'应用',exact:true}).isDisabled());
      }
    }
  } finally { await page.close(); }
});

test('即时取色允许连续输入和多次选色，外部替换值会关闭旧取色器', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inspector.html');
    await page.evaluate(async () => {
      await import('/dist/index.js');
      const input = document.createElement('gpc-color');
      document.body.replaceChildren(input);
      input.config = {label:'地点颜色', value:'#c66a37',
        onChange:value => { input.config = {...input.config,value}; }};
    });
    const color = page.getByRole('textbox',{name:'地点颜色',exact:true});
    const saved = () => page.locator('gpc-color').evaluate(el => el.config.value);
    await color.fill('#123');
    assert.equal(await saved(),'#c66a37');
    await color.press('End');await color.pressSequentially('456');
    assert.equal(await color.inputValue(),'#123456');
    assert.equal(await saved(),'#c66a37');
    await color.press('Enter');
    assert.equal(await saved(),'#123456');
    await color.fill('#oops');await color.press('Escape');assert.equal(await color.inputValue(),'#123456');
    await page.getByRole('button',{name:'地点颜色取色'}).click();
    const picker = page.getByRole('dialog',{name:'地点颜色取色器'});
    await picker.getByRole('button',{name:'使用 #6783bb'}).click();
    assert.equal(await saved(),'#6783bb');
    await picker.getByRole('textbox',{name:'取色器色值'}).fill('#100e98');
    assert.equal(await saved(),'#6783bb');
    await picker.getByRole('textbox',{name:'取色器色值'}).press('Enter');
    assert.equal(await saved(),'#100e98');
    await page.keyboard.press('Escape');
    assert.equal(await color.inputValue(),'#123456');
    await page.getByRole('button',{name:'地点颜色取色'}).click();
    await picker.getByRole('button',{name:'使用 #aa77a4'}).click();
    await picker.getByRole('button',{name:'恢复打开时的原色'}).click();
    assert.equal(await saved(),'#123456');
    assert.ok(await picker.isVisible());
    await picker.getByRole('button',{name:'使用 #6783bb'}).click();
    await page.locator('body').click({position:{x:1,y:1}});
    assert.ok(await picker.isHidden());
    assert.equal(await saved(),'#6783bb');
    await page.getByRole('button',{name:'地点颜色取色'}).click();
    await picker.getByRole('tab',{name:'最近',exact:true}).click();
    assert.equal(await picker.getByRole('button',{name:'使用 #6783bb'}).getAttribute('aria-pressed'),'true');
    await page.locator('gpc-color').evaluate(el => { el.config = {...el.config,value:'#225522'}; });
    await picker.waitFor({state:'hidden'});
    assert.equal(await color.inputValue(),'#225522');
  } finally { await page.close(); }
});

test('透明度输入可实时预览并在取消或失焦拒绝时恢复已提交值', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inputs.html');
    await page.evaluate(async () => {
      await import('/dist/index.js');
      const field = document.createElement('gpc-opacity');
      field.setAttribute('compact', '');
      field.style.width = '240px';
      const result = document.createElement('output');
      document.body.replaceChildren(field, result);
      field.config = {
        label: '颜色透明度', value: 100,
        onPreview(value) { result.textContent = `预览 ${value}`; },
        onCancel(message) { result.textContent = message || `恢复 ${field.config.value}`; },
        onChange(value) {
          result.textContent = `应用 ${value}`;
          field.config = { ...field.config, value };
        }
      };
    });
    const input = page.getByRole('spinbutton', { name: '颜色透明度', exact: true });
    const centers = await Promise.all([
      page.getByText('颜色透明度', { exact: true }), page.getByRole('slider'), input
    ].map(async control => {
      const { y, height } = await control.boundingBox();
      return y + height / 2;
    }));
    assert.ok(Math.max(...centers) - Math.min(...centers) < 3, '紧凑透明度的标签、滑杆和数值应在同一行');
    const result = page.locator('output');
    await input.fill('37.5');
    assert.equal(await result.innerText(), '预览 37.5');
    await input.press('Escape');
    assert.equal(await input.inputValue(), '100');
    assert.equal(await result.innerText(), '恢复 100');
    await input.fill('37.5');
    await input.press('Tab');
    assert.equal(await result.innerText(), '应用 37.5');
    await input.fill('120');
    await page.getByRole('alert').filter({ hasText: /0.*100/ }).waitFor();
    await input.press('Tab');
    assert.match(await result.innerText(), /0.*100/);
    assert.equal(await input.inputValue(), '37.5');
    await input.fill('42');
    await page.locator('gpc-opacity').evaluate(el => { el.config = {...el.config, disabled:true}; });
    assert.equal(await input.inputValue(), '37.5');
    assert.equal(await result.innerText(), '恢复 37.5');
  } finally { await page.close(); }
});

test('字段名能聚焦原生输入，半径无效时保留生效值，单项还原保留外半径', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  try {
    await page.goto(url + '/examples/inspector.html');
    const inner = page.getByRole('spinbutton', { name: '内半径', exact: true });
    await page.getByText('内半径', { exact: true }).first().click();
    assert.equal(await inner.evaluate(input => document.activeElement === input), true);
    await inner.fill('74');
    await inner.press('Enter');
    assert.match(await page.getByRole('alert').innerText(), /内半径必须小于外半径/);
    assert.equal(await page.locator('#effective-inner').innerText(), '40%');
    await inner.fill('39');
    await inner.press('Enter');
    assert.equal(await page.locator('#effective-inner').innerText(), '39%');
    await page.getByRole('button', {name:'内半径，自动（默认）'}).click();
    assert.equal(await inner.inputValue(), '40');
    assert.equal(await page.locator('#effective-outer').innerText(), '74%');
  } finally { await page.close(); }
});
test('键盘定位返回原序列，按列撤销条件保留其他筛选', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inspector.html');
    await page.getByRole('button', { name: '查看与定位', exact: true }).click();
    const locate = page.getByRole('button', { name: '查看主推产品的取值列映射' });
    await locate.press('Enter');
    const field = page.getByRole('combobox', { name: '主推产品取值列' });
    assert(await field.evaluate((el) => el.matches(':focus')));
    await field.selectOption('pear');
    await page.getByRole('button', { name: '返回序列' }).click();
    assert(await locate.evaluate((el) => el.matches(':focus')));
    assert.equal(await locate.innerText(), '梨销量');
    await page.getByRole('button', { name: '可移除条件标签', exact: true }).click();
    const visible = page.locator('#filtered-count');
    assert.equal(await visible.innerText(), '显示 9 / 12 行');
    const apple = page.getByRole('button', { name: '移除苹果销量筛选' });
    assert(await apple.evaluate((button) => button.scrollHeight <= button.clientHeight && button.scrollWidth <= button.clientWidth));
    await apple.click();
    assert.equal(await visible.innerText(), '显示 11 / 12 行');
    await page.getByRole('button', { name: '移除梨销量筛选' }).press('Enter');
    assert.equal(await visible.innerText(), '显示 12 / 12 行');
  } finally {
    await page.close();
  }
});
before(async () => {
  server = await serve(0);
  url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});

test('五种输入在同一个示例中预览、校验及独立还原', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  try {
    await page.goto(url + '/examples/inputs.html');
    const width = page.getByRole('spinbutton', { name: '折线线宽', exact: true });
    const line = page.locator('#rate-line');
    await width.fill('20.25');
    await width.press('Enter');
    assert.equal(await line.getAttribute('stroke-width'), '20.25');
    await page.getByLabel('折线线型', { exact: true }).selectOption('dashed');
    await page.getByRole('button', { name: '折线线宽，自动（默认）' }).click();
    assert.equal(await line.getAttribute('stroke-width'), '2');
    assert.notEqual(await line.getAttribute('stroke-dasharray'), 'none');
    const title = page.getByRole('textbox', { name: '图表标题' });
    await title.fill('订单趋势');
    assert.equal(await page.locator('#preview-title').textContent(), '订单趋势');
    await title.press('Escape');
    assert.equal(await page.locator('#preview-title').textContent(), '月度订单与转化率');
    const ime = await page.context().newCDPSession(page);
    await title.fill('A');
    await ime.send('Input.imeSetComposition', { text: 'suanli', selectionStart: 6, selectionEnd: 6 });
    assert.equal(await page.locator('#preview-title').textContent(), 'A');
    await ime.send('Input.insertText', { text: '算力节点' });
    assert.equal(await page.locator('#preview-title').textContent(), 'A算力节点');
    await title.press('Tab');
    await page.getByRole('radio', { name: '右', exact: true }).check();
    await page.getByLabel('显示图例', { exact: true }).uncheck();
    assert.ok(await page.getByRole('radio', { name: '右', exact: true }).isDisabled());
    await page.reload();
    assert.equal(await title.inputValue(), 'A算力节点');
    await page.getByLabel('显示图例', { exact: true }).check();
    const right = page.getByRole('radio', { name: '右', exact: true });
    assert.ok(await right.isChecked());
    await page.getByText('图例位置', { exact: true }).click();
    assert.ok(await right.evaluate(radio => radio.matches(':focus')));
    await page.keyboard.press('ArrowLeft');
    assert.ok(await page.getByRole('radio', { name: '中', exact: true }).isChecked());
    assert.equal(await width.inputValue(), '2');
  } finally {
    await page.close();
  }
});

test('实例保留分类覆盖，色标与图层按用户指定的顺序生成背景', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(3500);
  try {
    await page.goto(url);
    const nav = (name) => page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
    const current = () => page.locator('#current').textContent();
    await nav('按项配色');
    const rail = page.getByRole('textbox', { name: '轨道交通', exact: true });
    await rail.fill('#3570aa');
    await rail.press('Enter');
    await page.reload();
    assert.deepEqual(JSON.parse(await current()).itemColors, { 轨道交通: '#3570aa' });
    await nav('渐变色标');
    await page.getByRole('button', { name: '添加色标' }).click();
    const pos = page.getByRole('spinbutton', { name: '色标位置' });
    const stopColor = page.getByRole('textbox', {name:'所选色标',exact:true});
    const [colorBox, positionBox] = await Promise.all([stopColor.boundingBox(),pos.boundingBox()]);
    assert.ok(Math.abs(colorBox.y+colorBox.height/2-positionBox.y-positionBox.height/2) < 3);
    assert.ok(positionBox.x >= colorBox.x + colorBox.width);
    assert.equal(await page.getByText('所选色标',{exact:true}).first().isVisible(),false);
    await pos.fill('38');
    await pos.press('Enter');
    assert.match(await current(), /38%/);
    const railBox = await page.locator('gpc-gradient-stops .rail').boundingBox();
    const handle = await page.locator('gpc-gradient-stops .handle').first().boundingBox();
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(railBox.x + railBox.width * 0.2, railBox.y + 12, { steps: 3 });
    await page.locator('gpc-gradient-stops').evaluate((el) => {
      const stops = [
        { offset: 0, color: '#eeeeee' },
        { offset: 1, color: '#222222' }
      ];
      el.config = {
        ...el.config,
        value: stops,
        onChange: () => {
          window.overwroteGradient = true;
        }
      };
    });
    await page.mouse.up();
    assert.equal(await page.evaluate(() => Boolean(window.overwroteGradient)), false);
    await nav('填充图层');
    await page.getByRole('button', { name: '图层下移' }).click();
    assert.match(await current(), /background-image: url\(.*?linen\.svg\), radial-gradient/);
    const list = page.locator('gpc-fill-layers');
    await list.locator('[data-index="2"] .grip').dragTo(list.locator('[data-index="0"]'));
    assert.equal(
      await list.getByRole('button', { name: '线性渐变', exact: true }).getAttribute('aria-pressed'),
      'true'
    );
    await list.getByRole('button', { name: '移除选中图层' }).click();
    assert.doesNotMatch(await current(), /linear-gradient/);
    assert.match(await current(), /radial-gradient/);
  } finally {
    await page.close();
  }
});
after(async () => {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
});

test('分档表按宿主给定的区间计数，选色带保留现有分界', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/index.html#bands');
    const table = page.getByRole('table', {name:'分档明细'});
    const counts = () => table.locator('[data-count]').allTextContents();
    const split = page.getByRole('spinbutton', {name:'两档分界'});
    await table.waitFor();
    assert.deepEqual(await counts(), ['10','11']);
    await split.fill('30');
    await split.press('Enter');
    await page.getByRole('button', {name:'浅蓝 → 靛蓝'}).click();
    assert.deepEqual(await counts(), ['2','19']);
    const firstCell = page.locator('.heat b').first();
    assert.equal(await firstCell.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(238, 242, 252)');
    await page.reload();
    assert.equal(await split.inputValue(), '30');
    assert.deepEqual(await counts(), ['2','19']);
  } finally {
    await page.close();
  }
});

test('面积不透明度独立于主色，原图连续色阶只修改有效范围', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url);
    const nav = (label) =>
      page.getByRole('navigation').getByRole('button', { name: label, exact: true }).click();
    const current = async () => JSON.parse(await page.locator('#current').textContent());
    await nav('填充方式');
    await page.getByLabel('应用位置').selectOption('area');
    await page.getByRole('button', { name: '纯色', exact: true }).click();
    const solid = (await current()).areaStyle.color;
    await nav('透明度');
    await page.getByLabel('作用对象').selectOption('area');
    const opacity = page.getByRole('spinbutton', { name: '填充不透明度' });
    await opacity.fill('0');
    await opacity.press('Enter');
    assert.deepEqual((await current()).areaStyle, { color: solid, opacity: 0 });
    await nav('连续色阶');
    await page.getByLabel('应用位置').selectOption('scaleNative');
    const max = page.getByRole('spinbutton', { name: '最大值' });
    await max.fill('-1');
    await max.press('Enter');
    assert(await page.getByRole('alert').isVisible());
    assert.equal((await current()).visualMap.max, 120);
    assert.equal(await max.inputValue(), '-1');
    await page.locator('gpc-color-scale').evaluate((el) => {
      el.config = { ...el.config, value: { ...el.config.value, min: 10, max: 80 } };
    });
    assert.equal(await max.inputValue(), '80');
    assert.equal(await page.getByRole('alert').count(), 0);
    await max.fill('140');
    await max.press('Enter');
    assert.equal((await current()).visualMap.max, 140);
    assert.equal(await page.getByRole('button', { name: '浅黄 → 琥珀' }).count(), 0);
    await page.getByRole('checkbox', { name: '显示色尺' }).uncheck();
    assert.equal((await current()).visualMap.show, false);
  } finally {
    await page.close();
  }
});

test('取色器关闭保留，Esc 撤回，CSS 变量和小数透明度保留', async () => {
  const page = await browser.newPage();
  try {
    await page.route('**/isolated-panel', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    );
    await page.goto(url + '/isolated-panel');
    await page.evaluate(async () => {
      await import('/dist/index.js');
      document.body.style.setProperty('--rail', 'rgba(51,136,119,.5)');
      const el = document.createElement('gpc-color');
      window.changes = [];
      el.config = {
        label: '背景色',
        format: 'css',
        value: '#112233',
        onPreview(value) {
          window.painted = value;
        },
        onChange(value) {
          window.changes.push(value);
          el.config = { ...el.config, value };
        }
      };
      document.body.append(el);
    });
    const picker = page.getByRole('button', { name: '背景色取色' });
    await picker.click();
    await page.getByRole('textbox', { name: '取色器色值' }).fill('var(--rail)');
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(() => window.changes), []);
    assert.equal(await page.evaluate(() => window.painted), '#112233');
    await picker.click();
    await page.getByRole('textbox', { name: '取色器色值' }).fill('var(--rail)');
    await page.getByRole('button', { name: '关闭取色器', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.changes), ['var(--rail)']);
    assert.equal(
      await page.getByRole('textbox', { name: '背景色', exact: true }).inputValue(),
      'var(--rail)'
    );
    await picker.click();
    const alpha = page.getByRole('spinbutton', { name: '不透明度数值' });
    assert.equal(await alpha.inputValue(), '50');
    await alpha.fill('80');
    assert.equal(await alpha.inputValue(), '80');
    await page.getByRole('button', { name: '关闭取色器', exact: true }).click();
    await picker.click();
    assert.equal(await alpha.inputValue(), '80');
    await alpha.fill('100');
    await page.getByRole('button', { name: '关闭取色器', exact: true }).click();
    const finalColor = await page.evaluate(async () => {
      const { readColor } = await import('/dist/index.js');
      document.body.style.setProperty('--rail', '#0066cc');
      return readColor(document.querySelector('gpc-color').config.value, 'css', document.body);
    });
    assert.equal(finalColor.hex, '#0066cc');
    assert.equal(finalColor.alpha, 100);
    for (const authored of ['rgba(51, 136, 119, 0.375)', 'rgb(51 136 119 / 37.5%)']) {
      const raw = page.getByRole('textbox', { name:'背景色', exact:true });
      await raw.fill(authored);
      await raw.press('Enter');
      await picker.click();
      assert.equal(await alpha.inputValue(), '37.5');
      await page.getByRole('button', { name:'使用 #6783bb', exact:true }).click();
      await page.getByRole('button', { name:'关闭取色器', exact:true }).click();
      assert.equal(await raw.inputValue(), 'rgba(103, 131, 187, 0.375)');
    }
    await picker.click();
    await page.getByRole('textbox', { name: '取色器色值' }).fill('#ff0000');
    await page.locator('gpc-color').evaluate((el) => {
      window.painted = '#0000ff';
      el.config = { ...el.config, value: '#0000ff' };
    });
    assert.equal(await picker.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.evaluate(() => window.painted), '#0000ff');
    await page.locator('gpc-color').evaluate(el => { el.config = { ...el.config, swatchOnly:true }; });
    assert.equal(await page.getByRole('textbox', { name:'背景色', exact:true }).count(), 0);
    await picker.click();
    assert.equal(await page.getByRole('textbox', { name:'取色器色值' }).inputValue(), '#0000ff');
  } finally {
    await page.close();
  }
});

test('切对象清理草稿与报错，点还原不先提交，弹窗内 Esc 仅撤回草稿', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  try {
    await page.route('**/control-edges', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    );
    await page.goto(url + '/control-edges');
    await page.evaluate(async () => {
      await import('/dist/index.js');
      const events = window.events = [];
      const dialog = document.createElement('dialog');
      dialog.id = 'edge-dialog';
      const num = document.createElement('gpc-number');
      num.id = 'num';
      num.config = { scope: 'A', label: '线宽', value: 0, min: 0, max: 10,
        validate: (v) => (v == null || v <= 10 ? '' : '超出范围'),
        onChange: (v) => events.push(['num:change', num.config.scope, v]),
        onReset: () => { events.push(['num:reset']); num.config = { ...num.config, value: 0 }; } };
      const txt = document.createElement('gpc-text');
      txt.id = 'txt';
      txt.config = { scope: 'A', label: '标题', value: '默认',
        validate: (v) => (v.trim() ? '' : '不能为空'),
        onChange: (v) => events.push(['txt:change', txt.config.scope, v]),
        onReset: () => { events.push(['txt:reset']); txt.config = { ...txt.config, value: '默认' }; } };
      const color = document.createElement('gpc-color');
      color.config = { label: '描边色', value: '#112233', onChange: () => {} };
      const opacity = document.createElement('gpc-opacity');
      opacity.id = 'opacity';
      opacity.config = { label: '透明度', value: 80, onChange: () => {}, onCancel: () => {} };
      const insets = document.createElement('gpc-insets');
      insets.id = 'insets';
      insets.config = { scope: 'A', width: 200, height: 120, resettable: ['left'],
        value: { top: 10, right: 10, bottom: 10, left: 40 },
        onChange: (p) => events.push(['insets:change', p]),
        onReset: (side) => { events.push(['insets:reset', side]); insets.config = { ...insets.config, value: { ...insets.config.value, [side]: 8 } }; } };
      const range = document.createElement('gpc-range');
      range.id = 'range';
      range.config = { scope: 'A', label: '半径',
        fields: [
          { key: 'inner', label: '内半径', value: 40, defaultValue: 40 },
          { key: 'outer', label: '外半径', value: 70, defaultValue: 70 }
        ],
        validatePair: (a, b) => (a < b ? '' : '内半径必须小于外半径') };
      const typed = document.createElement('gpc-typed-value');
      typed.id = 'typed';
      typed.config = { scope: 'A', label: '平滑度', format: 'boolean-number', value: 0.8,
        number: { defaultValue: 0.35, min: 0, max: 1 },
        onChange: (v) => { typed.config = { ...typed.config, value: v }; } };
      const scale = document.createElement('gpc-color-scale');
      scale.id = 'scale';
      scale.config = { scope: 'A', label: '色阶', value: { min: 0, max: 100, show: true, colors: ['#fff', '#000'] },
        onChange: (v) => { scale.config = { ...scale.config, value: v }; } };
      const nextField = document.createElement('button');
      nextField.textContent = '下一字段';
      dialog.append(num, txt, color, opacity, insets, range, typed, scale, nextField);
      document.body.append(dialog);
      dialog.showModal();
    });

    const dialog = page.locator('#edge-dialog');
    const numInput = page.getByRole('spinbutton', { name: '线宽', exact: true });
    const decBtn = page.getByRole('button', { name: '减小线宽' });
    assert.equal(await decBtn.isDisabled(), true);
    await numInput.fill('5');
    assert.equal(await decBtn.isDisabled(), false);

    // 编辑草稿后直接点还原只触发 onReset，不先触发 onChange
    await page.getByRole('button', { name: '线宽，自动（默认）' }).click();
    const txtInput = page.getByRole('textbox', { name: '标题', exact: true });
    await txtInput.fill('新标题');
    await page.getByRole('button', { name: '标题，自动（默认）' }).click();
    const leftInput = page.getByRole('spinbutton', { name: '左留白（px）' });
    await leftInput.fill('35');
    await page.getByRole('button', { name: '还原左边' }).click();
    assert.deepEqual(await page.evaluate(() => window.events), [
      ['num:reset'], ['txt:reset'], ['insets:reset', 'left']
    ]);

    // 改值后改回原值再失焦，外部改 value 仍能同步
    await leftInput.fill('20');
    await leftInput.fill('8');
    await leftInput.blur();
    await page.locator('#insets').evaluate((el) => {
      el.config = { ...el.config, value: { ...el.config.value, left: 22 } };
    });
    assert.equal(await leftInput.inputValue(), '22');
    const minInput = page.locator('#scale').getByRole('spinbutton', { name: '最小值' });
    await minInput.fill('10');
    await minInput.fill('0');
    await minInput.blur();
    await page.locator('#scale').evaluate((el) => {
      el.config = { ...el.config, value: { ...el.config.value, min: 15 } };
    });
    assert.equal(await minInput.inputValue(), '15');

    // 同值切换 scope 清理草稿、报错与 lastNumber
    await numInput.fill('99');
    await numInput.press('Enter');
    await txtInput.fill('   ');
    await txtInput.press('Enter');
    await leftInput.fill('999');
    await leftInput.press('Enter');
    await page.getByRole('spinbutton', { name: '内半径', exact: true }).fill('80');
    await page.getByRole('spinbutton', { name: '内半径', exact: true }).press('Enter');
    await minInput.fill('200');
    await minInput.press('Enter');
    await page.evaluate(() => {
      for (const id of ['num', 'txt', 'insets', 'scale']) {
        const el = document.getElementById(id);
        el.config = { ...el.config, scope: 'B' };
      }
      const range = document.getElementById('range');
      range.config = { ...range.config, scope: 'B', fields: [
        { key: 'minW', label: '最小宽', value: 10 }, { key: 'maxW', label: '最大宽', value: 20 }
      ] };
      const typed = document.getElementById('typed');
      typed.config = { ...typed.config, scope: 'B', value: false };
    });
    assert.equal(await numInput.getAttribute('aria-invalid'), 'false');
    assert.equal(await txtInput.getAttribute('aria-invalid'), 'false');
    assert.equal(await leftInput.getAttribute('aria-invalid'), 'false');
    assert.equal(await minInput.getAttribute('aria-invalid'), 'false');
    assert.equal(await page.locator('#range').getByRole('alert').count(), 0);
    await page.locator('#typed').getByRole('radio', { name: '指定系数' }).check();
    assert.equal(await page.locator('#typed').evaluate((el) => el.config.value), 0.35);

    // 弹窗内有草稿时按 Escape 仅撤回草稿不关弹窗，干净态再按才关闭
    for (const [input, dirty, clean] of [
      [numInput, '8', '0'],
      [txtInput, '草稿', '默认'],
      [page.getByRole('textbox', { name: '描边色', exact: true }), '#oops', '#112233'],
      [page.getByRole('spinbutton', { name: '透明度', exact: true }), '45', '80'],
      [leftInput, '55', '22'],
      [minInput, '30', '15']
    ]) {
      await input.fill(dirty);
      await input.press('Escape');
      assert.equal(await dialog.evaluate((d) => d.open), true);
      assert.equal(await input.inputValue(), clean);
    }
    for (const [id, input, dirty] of [
      ['num', numInput, '7'], ['txt', txtInput, '新标题'], ['scale', minInput, '17'],
      ['insets', leftInput, '17'], ['opacity', page.getByRole('spinbutton', {name:'透明度', exact:true}), '42'],
      ['range', page.getByRole('spinbutton', {name:'最小宽'}), '12']
    ]) {
      await input.fill(dirty);
      const writes = await page.locator('#' + id).evaluate(async el => {
        const writes = [];
        el.config = {...el.config, scope:'另一张图', onChange: value => writes.push(value)};
        document.getElementById('edge-dialog').querySelector('button').focus();
        await el.updateComplete;
        return writes;
      });
      assert.deepEqual(writes, [], id);
    }
    await numInput.press('Escape');
    assert.equal(await dialog.evaluate((d) => d.open), false);
  } finally {
    await page.close();
  }
});

test('选择控件被拒绝时回弹，禁用态全链路生效，动态插槽与缺省回调不抛错', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.route('**/control-guards', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    );
    await page.goto(url + '/control-guards');
    await page.evaluate(async () => {
      await import('/dist/index.js');
      const sw = document.createElement('gpc-switch');
      sw.config = { label: '启用', value: false, onChange: () => {} };
      const seg = document.createElement('gpc-segments');
      seg.config = { label: '对齐', value: 'left', options: { left: '左', right: '右' }, onChange: () => {} };
      const sel = document.createElement('gpc-select');
      sel.config = { label: '类型', value: 'a', options: { a: '甲', b: '乙' }, onChange: () => {} };
      const scale = document.createElement('gpc-color-scale');
      scale.id = 'reject-scale';
      scale.config = { label: '色尺', value: { min: 0, max: 10, show: false, colors: ['#fff', '#000'] }, onChange: () => {} };

      const fill = document.createElement('gpc-fill');
      fill.id = 'dis-fill';
      fill.config = { label: '填充', baseColor: '#112233', disabled: true };
      const fillFields = document.createElement('gpc-fill');
      fillFields.id = 'dis-fill-fields';
      fillFields.config = { disabled: true, fields: {
        type: 'solid', collapseOpacity: '80%',
        color: { label: '纯色', value: '#112233' },
        opacity: { ariaLabel: '纯色不透明度', value: 80 }
      } };
      const items = document.createElement('gpc-item-colors');
      items.id = 'dis-items';
      items.config = { label: '按项', disabled: true, items: [{ id: 'a', label: '项A', color: '#112233' }] };
      const list = document.createElement('gpc-color-list');
      list.id = 'dis-list';
      list.config = { label: '列表', disabled: true, value: ['#112233', '#445566'] };
      const disScale = document.createElement('gpc-color-scale');
      disScale.id = 'dis-scale';
      disScale.config = { label: '禁用色阶', disabled: true,
        presets: [{ id: 'p', label: '预设', colors: ['#fff', '#000'] }],
        value: { min: 0, max: 10, show: true, colors: ['#fff', '#000'] } };
      const layers = document.createElement('gpc-fill-layers');
      layers.id = 'dis-layers';
      layers.config = { label: '图层', disabled: true, selectedId: '1',
        kinds: [{ id: 'solid', label: '纯色' }],
        value: [{ id: '1', label: '层1', preview: '#112233', visible: true }] };
      const stroke = document.createElement('gpc-stroke');
      stroke.id = 'dis-stroke';
      stroke.config = {
        width: { value: 2, disabled: true }, line: { value: 'solid', disabled: true },
        color: { value: '#112233', disabled: true }, opacity: { value: 80, disabled: true }
      };

      const modeNoCb = document.createElement('gpc-fill-mode');
      modeNoCb.config = { value: 'solid' };
      const dynText = document.createElement('gpc-text');
      dynText.id = 'dyn-text';
      dynText.config = { label: '动态', value: 'hello', disabled: true };
      const dynSel = document.createElement('gpc-select');
      dynSel.id = 'dyn-sel';
      dynSel.config = { label: '动态选', value: 'b' };

      document.body.append(sw, seg, sel, scale, fill, fillFields, items, list, disScale, layers, stroke, modeNoCb, dynText, dynSel);
    });

    await page.getByRole('checkbox', { name: '启用' }).click();
    assert.equal(await page.getByRole('checkbox', { name: '启用' }).isChecked(), false);
    await page.getByRole('radio', { name: '右' }).click();
    assert.equal(await page.getByRole('radio', { name: '左' }).isChecked(), true);
    await page.getByRole('combobox', { name: '类型' }).selectOption('b');
    assert.equal(await page.getByRole('combobox', { name: '类型' }).inputValue(), 'a');
    await page.locator('#reject-scale').getByRole('checkbox', { name: '显示色尺' }).click();
    assert.equal(await page.locator('#reject-scale').getByRole('checkbox', { name: '显示色尺' }).isChecked(), false);

    assert.equal(await page.locator('#dis-fill').getByRole('button', { name: '编辑填充' }).isDisabled(), true);
    assert.equal(await page.locator('#dis-fill-fields').getByRole('button', { name: /纯色不透明度/ }).isDisabled(), true);
    assert.equal(await page.locator('#dis-items').getByRole('button', { name: '项A 图表原色' }).isDisabled(), true);
    assert.equal(await page.locator('#dis-items').getByRole('button', { name: '项A取色' }).isDisabled(), true);
    assert.equal(await page.locator('#dis-list').getByRole('button', { name: '添加颜色' }).isDisabled(), true);
    assert.equal(await page.locator('#dis-scale').getByRole('spinbutton', { name: '最小值' }).isDisabled(), true);
    assert.equal(await page.locator('#dis-scale').getByRole('button', { name: /预设/ }).isDisabled(), true);
    assert.equal(await page.locator('#dis-layers').getByRole('button', { name: '层1', exact: true }).isDisabled(), true);
    assert.equal(await page.locator('#dis-layers').getByRole('combobox', { name: '添加填充层' }).isDisabled(), true);
    assert.equal(await page.locator('#dis-stroke').getByRole('button', { name: /透明度/ }).isDisabled(), true);

    await page.evaluate(() => {
      const opacity = { label: '可调透明度', ariaLabel: '可调透明度', value: 80,
        onChange: value => window.savedOpacity.push(value) };
      window.savedOpacity = [];
      const fill = document.getElementById('dis-fill-fields');
      fill.config = { fields: { ...fill.config.fields, color: { value: '#112233', disabled: true }, opacity } };
      const stroke = document.getElementById('dis-stroke');
      stroke.config = { ...stroke.config, opacity };
    });
    for (const id of ['dis-fill-fields', 'dis-stroke']) {
      const field = page.locator('#' + id);
      await field.getByRole('button', { name: /可调透明度/ }).click();
      const opacity = field.getByRole('spinbutton', { name: '可调透明度' });
      await opacity.fill('61');
      await opacity.press('Enter');
    }
    assert.deepEqual(await page.evaluate(() => window.savedOpacity), [61, 61]);

    await page.getByRole('button', { name: '渐变' }).click();
    await page.evaluate(() => {
      const inp = document.createElement('input');
      inp.setAttribute('aria-label', '槽内输入');
      document.getElementById('dyn-text').append(inp);
      const sel = document.createElement('select');
      sel.innerHTML = '<option value="a">A</option><option value="b">B</option>';
      document.getElementById('dyn-sel').append(sel);
    });
    const slotted = page.getByRole('textbox', { name: '槽内输入' });
    assert.equal(await slotted.inputValue(), 'hello');
    assert.equal(await slotted.isDisabled(), true);
    await page.locator('#dyn-text').evaluate(el => { el.config = {...el.config, disabled:false}; });
    assert.equal(await slotted.isEnabled(), true);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('主题变量失效时保留色带和调色板草稿，更换颜色或恢复变量后可以保存', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inputs.html');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [ramp, restoreVariable] of [[true, false], [false, false], [false, true]]) {
      await page.evaluate(ramp => {
        document.body.style.setProperty('--brand', '#a34d39');
        const editor = document.createElement(ramp ? 'gpc-color-ramp-editor' : 'gpc-color-palette-editor');
        editor.id = 'editor';
        editor.config = {
          name: '原方案',
          value: ramp ? [{offset:0, color:'var(--brand)'}, {offset:1, color:'#022377'}] : ['var(--brand)'],
          onChange: (value, name) => { window.saved = { value, name }; }
        };
        window.saved = null;
        document.getElementById('editor')?.remove();
        document.body.append(editor);
      }, ramp);
      const editor = page.locator('#editor');
      await editor.getByRole('button', { name: /编辑/ }).click();
      const dialog = editor.getByRole('dialog');
      await dialog.getByRole('textbox', { name: /名称/ }).fill('新方案');
      await page.evaluate(() => document.body.style.removeProperty('--brand'));
      await dialog.getByRole('button', { name:'保存' }).click();
      assert.equal(await page.evaluate(() => window.saved), null);
      assert.ok(await dialog.isVisible());
      if (!ramp) {
        await dialog.getByRole('button', { name:'更多操作' }).click();
        assert.equal(await dialog.getByRole('button', { name:'更多操作' }).getAttribute('aria-expanded'), 'true');
      }
      assert.match(await dialog.getByRole('alert').innerText(), /颜色/);
      if (restoreVariable) {
        await page.evaluate(() => document.body.style.setProperty('--brand', '#2468ac'));
      } else {
        const color = dialog.getByRole('textbox', { name: ramp ? '色标颜色' : '第 1 色', exact:true });
        await color.fill('#123456');
        await color.press('Enter');
      }
      await dialog.getByRole('button', { name:'保存' }).click();
      assert.deepEqual(await page.evaluate(() => window.saved), {
        name: '新方案',
        value: ramp ? [{offset:0, color:'#123456'}, {offset:1, color:'#022377'}] : [restoreVariable ? 'var(--brand)' : '#123456']
      });
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('切换填充对象时撤回原色标预览，失焦不会保存到新对象', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(url + '/examples/inputs.html');
    await page.evaluate(() => {
      const fill = document.createElement('gpc-fill');
      window.fillEvents = [];
      const baseColor = {type:'linear', colorStops:[{offset:0, color:'#223344'}, {offset:1, color:'#eef0f0'}]};
      window.selectFill = scope => {
        fill.config = {scope, baseColor, immediate:true,
          onPreview: value => window.fillEvents.push([scope, value ? '预览' : '撤回']),
          onChange: () => window.fillEvents.push([scope, '保存'])};
      };
      window.selectFill('A');
      document.body.prepend(fill);
    });
    const fill = page.locator('gpc-fill');
    await fill.getByRole('button', {name:'编辑填充颜色'}).click();
    await fill.getByRole('button', {name:'所选色标取色'}).click();
    await fill.getByRole('textbox', {name:'取色器色值'}).fill('#556677');
    await page.evaluate(() => {
      window.selectFill('B');
      document.querySelector('[data-host=native]').focus();
    });
    assert.deepEqual(await page.evaluate(() => window.fillEvents), [['A', '预览'], ['A', '撤回']]);
    await fill.getByRole('spinbutton', {name:'色标位置'}).fill('17');
    await page.evaluate(() => {
      window.selectFill('C');
      document.querySelector('[data-host=css]').focus();
    });
    assert.equal(await fill.getByRole('spinbutton', {name:'色标位置'}).inputValue(), '0');
    assert.deepEqual(await page.evaluate(() => window.fillEvents), [['A', '预览'], ['A', '撤回']]);
  } finally {
    await page.close();
  }
});
