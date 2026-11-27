import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

test('描边线宽可以预览和取消，线型及颜色单独提交', async (t) => {
  const server = await serve(0);
  t.after(() => new Promise(done => server.close(done)));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + server.address().port + '/examples/composite.html');
  const stroke = page.locator('gpc-stroke');
  await page.evaluate(() => {
    const control = document.createElement('gpc-stroke');
    const sample = document.createElement('div');
    sample.id = 'stroke-sample';
    sample.style.border = '3px solid #234567';
    document.body.replaceChildren(control, sample);
    control.config = {
      width: { value: 3, onPreview: n => { sample.style.borderWidth = n + 'px'; },
        onChange: n => { sample.dataset.width = n; } },
      line: { value: 'solid', onChange: v => { sample.style.borderStyle = v; } },
      color: { value: '#234567', onChange: v => { sample.style.borderColor = v; } }
    };
  });
  const width = stroke.getByRole('spinbutton', { name: '线宽', exact: true });
  await width.fill('1.5', { timeout: 2500 });
  const sample = page.locator('#stroke-sample');
  assert.equal(await sample.evaluate(el => el.style.borderWidth), '1.5px');
  assert.equal(await sample.getAttribute('data-width'), null);
  await width.press('Escape');
  assert.equal(await sample.evaluate(el => el.style.borderWidth), '3px');
  await width.fill('1.5');
  await width.press('Enter');
  await stroke.getByRole('combobox', { name: '线型' }).selectOption('dashed');
  await stroke.getByRole('textbox', { name: '颜色', exact: true }).fill('#bc3542');
  await stroke.getByRole('textbox', { name: '颜色', exact: true }).press('Enter');
  assert.equal(await sample.getAttribute('data-width'), '1.5');
  assert.equal(await sample.evaluate(el => el.style.borderTopStyle + ' ' + el.style.borderTopColor), 'dashed rgb(188, 53, 66)');
  await stroke.evaluate(el => {
    const sample = document.getElementById('stroke-sample');
    sample.dataset.width = '3';
    el.config = {...el.config, width:{...el.config.width, value:3, onReset() {
      delete sample.dataset.width;
      el.config = {...el.config, width:{...el.config.width, onReset:undefined}};
    }}};
  });
  await width.fill('7');
  await stroke.getByRole('button', {name:'线宽，自动（默认）'}).click();
  await stroke.getByRole('combobox', {name:'线型'}).focus();
  assert.equal(await width.inputValue(), '3');
  assert.equal(await sample.getAttribute('data-width'), null);
});

test('组合配置保留有效范围、原始值类型和各轴的独立覆盖', async (t) => {
  const server = await serve(0);
  t.after(() => new Promise((done) => server.close(done)));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  await page.goto('http://127.0.0.1:' + server.address().port + '/examples/composite.html');
  const field = (label) => page.getByRole('spinbutton', { name: label, exact: true });
  const reset = (label) => page.getByRole('button', { name: label + '，自动（默认）', exact: true }).click();
  const effective = () => page.locator('#effective').textContent().then(JSON.parse);
  async function enter(input, value) {
    await input.fill(String(value));
    await input.press('Enter');
  }
  await enter(field('内半径'), 20);
  await enter(field('外半径'), 30);
  await reset('内半径');
  assert.match(await page.getByRole('alert').innerText(), /内半径/);
  assert.deepEqual(await effective(), { innerRadius: 20, outerRadius: 30 });
  await enter(field('外半径'), 82);
  await reset('内半径');
  await page.reload();
  assert.deepEqual(await effective(), { innerRadius: 40, outerRadius: 82 });
  await page.getByRole('button', { name: '单位与特殊值' }).click();
  await page.getByLabel('应用示例').selectOption('bar');
  const width = page.getByRole('textbox', { name: '柱宽' });
  await enter(width, '60');
  await page.getByRole('button', { name: '填入 60%', exact: true }).click();
  assert.deepEqual(await effective(), { barWidth: 60 });
  await width.press('Enter');
  assert.deepEqual(await effective(), { barWidth: '60%' });
  await enter(width, 'auto');
  assert.match(await page.getByRole('alert').innerText(), /柱宽/);
  await width.press('Escape');
  assert.equal(await width.inputValue(), '60%');
  await page.getByLabel('应用示例').selectOption('smooth');
  await page.getByRole('radio', { name: '指定系数' }).check();
  await enter(field('系数'), 0.37);
  assert.deepEqual(await effective(), { smooth: 0.37 });
  await enter(field('系数'), 0);
  assert.deepEqual(await effective(), { smooth: 0 });
  await reset('平滑度');
  assert.deepEqual(await effective(), { smooth: false });
  await page.getByRole('button', { name: '坐标与对齐' }).click();
  await enter(field('水平 X'), 50);
  await enter(field('垂直 Y'), 62);
  await reset('水平 X');
  assert.deepEqual(await effective(), { centerX: 31, centerY: 62 });
});

test('CSS 输入把每次草稿交回宿主，输入法可单独取消选词', async t => {
  const server = await serve(0);
  t.after(() => new Promise(done => server.close(done)));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + server.address().port + '/examples/composite.html');
  await page.evaluate(async () => {
    const field = document.createElement('gpc-typed-value');
    document.body.append(field);
    await field.updateComplete;
    const input = document.createElement('input');
    input.setAttribute('aria-label', '测试宽度');
    field.append(input);
    const events = window.unitEvents = [];
    field.config = {value: '50%', onStart: () => events.push('start'),
      onPreview: raw => events.push(raw), onFinish: commit => events.push(commit)};
  });
  const input = page.getByRole('textbox', {name: '测试宽度'});
  await input.fill('60%');
  await input.evaluate(node => {
    node.dispatchEvent(new InputEvent('input', {isComposing:true, data:'p', bubbles:true, composed:true}));
    node.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', isComposing:true, bubbles:true, composed:true}));
  });
  assert.deepEqual(await page.evaluate(() => window.unitEvents), ['start', '60%']);
  await input.press('Escape');
  await input.press('Tab');
  assert.deepEqual(await page.evaluate(() => window.unitEvents), ['start', '60%', false]);
  await input.fill('80%'); await input.press('Enter');
  assert.deepEqual(await page.evaluate(() => window.unitEvents), ['start', '60%', false, 'start', '80%', true]);
  await input.fill('44px');
  await input.evaluate(node => {
    const field = node.parentElement;
    field.config = {scope:'B', value:'20px', onFinish:() => window.unitEvents.push('B')};
    node.blur();
  });
  assert.deepEqual(await page.evaluate(() => window.unitEvents.slice(-3)), ['start', '44px', false]);
  assert.equal(await input.inputValue(), '20px');
});
