import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const EXPECTED_CONTROLS = [
  'gpc-color',
  'gpc-opacity',
  'gpc-fill-mode',
  'gpc-item-colors',
  'gpc-color-list',
  'gpc-scale-strip',
  'gpc-fill',
  'gpc-fill-geometry',
  'gpc-gradient-stops',
  'gpc-fill-layers',
  'gpc-color-palette-picker',
  'gpc-color-palette-editor',
  'gpc-color-ramp-picker',
  'gpc-color-ramp-editor',
  'gpc-color-scale',
  'gpc-scale-ramp',
  'gpc-scale-bands',
  'gpc-stroke'
];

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

test('颜色集中展示页挂载全部 18 个控件，支持主题切换、禁用态和实时交互', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  try {
    await page.goto(`${url}/examples/color-showcase.html`, { waitUntil: 'networkidle' });

    // Every color-series custom element is mounted with rendered Shadow DOM
    for (const tag of EXPECTED_CONTROLS) {
      const count = await page.locator(tag).count();
      assert.ok(count >= 1, `expected at least one <${tag}>`);
      const hasShadow = await page.locator(tag).first().evaluate((el) => Boolean(el.shadowRoot?.children.length));
      assert.ok(hasShadow, `expected <${tag}> shadowRoot to render`);
    }

    // Theme switching updates root data-theme
    await page.getByRole('button', { name: '深色', exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.getByRole('button', { name: '浅色', exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');

    // Interactive check: expand gpc-stroke opacity drawer and verify label-free opacity track
    const strokeCard = page.locator('[data-control="gpc-stroke"]');
    await strokeCard.locator('gpc-stroke button.alpha').click();
    await strokeCard.locator('gpc-stroke gpc-opacity').waitFor({ state: 'visible' });

    // Interactive check: click item in gpc-item-colors updates status bar
    const itemCard = page.locator('[data-control="gpc-item-colors"]');
    await itemCard.locator('gpc-item-colors .item').first().click();
    assert.match(await itemCard.locator('.ev-val').innerText(), /east/);

    // Global disabled toggle disables inputs and restores them on reset
    await page.getByRole('button', { name: '禁用态', exact: true }).click();
    assert.equal(await strokeCard.locator('gpc-stroke button.alpha').isDisabled(), true);
    await page.getByRole('button', { name: '全部重置', exact: true }).click();
    assert.equal(await strokeCard.locator('gpc-stroke button.alpha').isDisabled(), false);

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
