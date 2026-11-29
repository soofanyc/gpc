import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

let browser, server, url;

before(async () => {
  server = await serve(0);
  url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});

after(async () => {
  await browser?.close();
  server?.close();
});

test('全局方案 A：未改不显示回退，已改显示 5px 主题点并在悬停时原位显露 SVG 箭头，gpc-info-hint 轻浮层正常开关', async () => {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`${url}/examples/inputs.html`, { waitUntil: 'networkidle' });

    await page.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'plan-a-host';
      host.style.cssText = 'position:fixed;top:24px;left:24px;z-index:9999;width:300px;padding:16px;background:var(--surface,#fff);border:1px solid var(--line,#ddd);border-radius:10px;display:grid;gap:12px;';

      window.__actions = [];
      const untouched = document.createElement('gpc-number');
      untouched.id = 'num-untouched';
      untouched.config = { label: '字号', value: 14, unit: 'px', onChange: () => {} };

      const modified = document.createElement('gpc-number');
      modified.id = 'num-modified';
      modified.config = {
        label: '字号',
        value: 18,
        unit: 'px',
        resetAriaLabel: '字号，还原原稿',
        onChange: () => {},
        onReset: () => window.__actions.push('reset-size'),
        info: {
          kind: 'warn',
          title: '默认字号已被局部覆盖',
          text: '标题与坐标轴已设置独立字号，优先于此处设置。',
          meta: ['路径：option.textStyle.fontSize', '实图：18 px'],
          actions: [{ label: '查看详情', onClick: () => window.__actions.push('info-action') }]
        }
      };

      const fillIdle = document.createElement('gpc-fill');
      fillIdle.id = 'fill-idle';
      fillIdle.config = {
        label: '填充颜色',
        baseColor: '#31877a',
        baseOpacity: 100,
        value: {},
        onChange: () => {}
      };

      host.append(untouched, modified, fillIdle);
      document.body.append(host);
    });

    // 1. Unmodified control has ZERO gpc-reset button and single-line horizontal label
    assert.equal(await page.locator('#num-untouched gpc-reset').count(), 0);
    const labelBox = await page.locator('#num-untouched gpc-field-label').boundingBox();
    assert.ok(labelBox.width >= 20 && labelBox.height <= 28, `label collapsed vertically: ${JSON.stringify(labelBox)}`);

    // 2. Idle collapsed gpc-fill has ZERO reset buttons and ZERO disabled footer
    assert.equal(await page.locator('#fill-idle gpc-reset').count(), 0);
    assert.equal(await page.locator('#fill-idle .footer').count(), 0);

    // 3. Modified control has 5px dot at rest (dot opacity 1, svg opacity 0), reveals SVG on hover
    const mod = page.locator('#num-modified');
    const dotOpacityIdle = await mod.locator('gpc-reset .mod-dot').evaluate((el) => Number(getComputedStyle(el).opacity));
    const svgOpacityIdle = await mod.locator('gpc-reset svg').evaluate((el) => Number(getComputedStyle(el).opacity));
    assert.equal(dotOpacityIdle, 1);
    assert.equal(svgOpacityIdle, 0);

    await mod.hover();
    await page.waitForTimeout(180);
    const dotOpacityHover = await mod.locator('gpc-reset .mod-dot').evaluate((el) => Number(getComputedStyle(el).opacity));
    const svgOpacityHover = await mod.locator('gpc-reset svg').evaluate((el) => Number(getComputedStyle(el).opacity));
    assert.equal(dotOpacityHover, 0);
    assert.equal(svgOpacityHover, 1);

    // Clicking reset fires callback
    await mod.getByRole('button', { name: '字号，还原原稿', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__actions), ['reset-size']);

    // 4. gpc-info-hint (!) opens popover, shows text & meta, fires action, and closes on Esc
    const hintBtn = mod.locator('gpc-info-hint button.trigger');
    await hintBtn.click();
    const pop = mod.locator('gpc-info-hint .popover');
    await pop.waitFor({ state: 'visible' });
    assert.match(await pop.innerText(), /标题与坐标轴已设置独立字号/);
    assert.match(await pop.innerText(), /option\.textStyle\.fontSize/);
    await pop.getByRole('button', { name: '查看详情', exact: true }).click();
    await pop.waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => window.__actions), ['reset-size', 'info-action']);

    await hintBtn.click();
    await pop.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await pop.waitFor({ state: 'hidden' });

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('标准 gpc-select 单行不换行、自定义 Popover 选值与 selectOption 兼容；透明背景色首次选色自动不透明并可回退', async () => {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`${url}/examples/inputs.html`, { waitUntil: 'networkidle' });

    await page.evaluate(() => {
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;top:24px;left:24px;z-index:9999;width:136px;padding:12px;background:#fff;border:1px solid #ddd;border-radius:10px;display:grid;gap:12px;';

      window.__selVal = 'normal';
      const sel = document.createElement('gpc-select');
      sel.id = 'narrow-select';
      const syncSel = () => {
        sel.config = {
          label: '字重',
          value: window.__selVal,
          options: { normal: '常规 (normal)', bold: '粗体 (bold)', 500: '中等 (500)' },
          onChange: (v) => {
            window.__selVal = v;
            syncSel();
          }
        };
      };
      syncSel();

      window.__bgVal = {};
      const bg = document.createElement('gpc-fill');
      bg.id = 'bg-transparent';
      const syncBg = () => {
        bg.config = {
          label: '背景色',
          compact: true,
          baseColor: 'transparent',
          showOverallOpacity: false,
          value: window.__bgVal,
          onReset: window.__bgVal.paint ? () => { window.__bgVal = {}; syncBg(); } : undefined,
          resetAriaLabel: '背景色，还原原稿',
          onChange: (next) => { window.__bgVal = next; syncBg(); }
        };
      };
      syncBg();

      host.append(sel, bg);
      document.body.append(host);
    });

    // 1. Narrow gpc-select stays strictly single-line (height 30px)
    const sel = page.locator('#narrow-select');
    const trigBox = await sel.locator('.trigger').boundingBox();
    assert.ok(trigBox.height <= 31, `trigger height overflowed: ${trigBox.height}`);

    // Click opens custom Popover listbox, splits main + sub labels, and picks bold
    await sel.locator('select.native-proxy').click();
    const pop = sel.locator('.popover');
    await pop.waitFor({ state: 'visible' });
    assert.equal(await pop.locator('.opt-sub', { hasText: 'normal' }).count(), 1);
    await pop.getByRole('option', { name: /粗体/ }).click();
    await pop.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => window.__selVal), 'bold');

    // Playwright native selectOption() + inputValue() remain compatible
    const combo = sel.getByRole('combobox', { name: '字重', exact: true });
    await combo.selectOption('500');
    assert.equal(await combo.inputValue(), '500');

    // 2. Transparent baseColor lifts alpha from 0 -> 100 on first hex entry, shows reset while dirty and after apply
    const bg = page.locator('#bg-transparent');
    assert.equal(await bg.locator('gpc-reset').count(), 0);
    await bg.getByRole('button', { name: '编辑背景色', exact: true }).click();
    const hexInput = bg.getByRole('textbox', { name: '纯色颜色', exact: true });
    await hexInput.fill('#336699');
    await hexInput.press('Enter');
    // Reset dot appears immediately during dirty preview
    assert.equal(await bg.locator('gpc-reset').count(), 1);
    await bg.getByRole('button', { name: '应用', exact: true }).click();
    // Collapsed cleanly and saved opaque #336699 (NOT rgba(..., 0))
    assert.equal(await bg.evaluate((el) => el.config.value.paint.solid), '#336699');
    assert.equal(await bg.getByRole('button', { name: '应用', exact: true }).count(), 0);
    assert.equal(await bg.locator('gpc-reset').count(), 1);

    // One-click Plan A reset restores transparent
    await bg.getByRole('button', { name: '背景色，还原原稿', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__bgVal), {});
    assert.equal(await bg.locator('gpc-reset').count(), 0);

    // 3. Slotted gpc-select with optgroup uses custom Popover, syncs imperative value, and fires change
    await page.evaluate(() => {
      window.__slottedChanges = [];
      const wrap = document.createElement('gpc-select');
      wrap.id = 'slotted-select';
      wrap.setAttribute('compact', '');
      wrap.innerHTML = `<select aria-label="地图范围">
        <optgroup label="区域"><option value="china">全国</option><option value="guangdong">广东省</option></optgroup>
        <optgroup label="自定义"><option value="world">世界</option></optgroup>
      </select>`;
      wrap.querySelector('select').addEventListener('change', (e) => window.__slottedChanges.push(e.target.value));
      document.body.append(wrap);
    });
    const slottedWrap = page.locator('#slotted-select');
    assert.equal(await slottedWrap.locator('.trigger .name').innerText(), '全国');
    await slottedWrap.evaluate((el) => { el.querySelector('select').value = 'world'; });
    assert.equal(await slottedWrap.locator('.trigger .name').innerText(), '世界');
    await slottedWrap.locator('select').click();
    const slottedPop = slottedWrap.locator('.popover');
    await slottedPop.waitFor({ state: 'visible' });
    assert.equal(await slottedPop.locator('.opt-group').count(), 2);
    await slottedPop.getByRole('option', { name: '广东省', exact: true }).click();
    await slottedPop.waitFor({ state: 'hidden' });
    assert.equal(await slottedWrap.locator('select').inputValue(), 'guangdong');
    assert.deepEqual(await page.evaluate(() => window.__slottedChanges), ['guangdong']);

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
