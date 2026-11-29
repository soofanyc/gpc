import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

let browser, server, url;

before(async () => {
  server = await serve(0);
  url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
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
