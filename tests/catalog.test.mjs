import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const EXPECTED_CONTROLS = [
  'gpc-number', 'gpc-slider', 'gpc-text', 'gpc-switch', 'gpc-select', 'gpc-segments', 'gpc-font-family', 'gpc-search', 'gpc-multiline',
  'gpc-section', 'gpc-field-label', 'gpc-feedback', 'gpc-info-hint', 'gpc-reset', 'gpc-tag', 'gpc-count', 'gpc-locate', 'gpc-remove', 'gpc-filter-chip',
  'gpc-stroke', 'gpc-corners', 'gpc-typography', 'gpc-box-position', 'gpc-range', 'gpc-typed-value', 'gpc-position', 'gpc-insets',
  'gpc-color', 'gpc-opacity', 'gpc-fill-mode', 'gpc-item-colors', 'gpc-color-list', 'gpc-scale-strip',
  'gpc-fill', 'gpc-fill-geometry', 'gpc-gradient-stops', 'gpc-fill-layers',
  'gpc-color-palette-picker', 'gpc-color-palette-editor',
  'gpc-color-ramp-picker', 'gpc-color-ramp-editor', 'gpc-color-scale', 'gpc-scale-ramp', 'gpc-scale-bands',
  'gpc-thumbnail-gallery', 'gpc-image-picker', 'gpc-background-image-settings',
  'gpc-json-editor'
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

test('全量原子组件总览页挂载全部 48 个 gpc-* 控件，支持暖灰 / 暮色切换、检索与禁用态', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`${url}/examples/catalog.html`, { waitUntil: 'networkidle' });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const mounted = await page.evaluate(async (tags) => {
      await Promise.all(tags.map((t) => customElements.whenDefined(t)));
      return tags.map((t) => ({
        tag: t,
        cardCount: document.querySelectorAll(`[data-control="${t}"]`).length,
        elCount: document.querySelectorAll(`[data-control="${t}"] ${t}`).length
      }));
    }, EXPECTED_CONTROLS);

    assert.equal(EXPECTED_CONTROLS.length, 48);
    for (const item of mounted) {
      assert.equal(item.cardCount, 1, `missing card for ${item.tag}`);
      assert.ok(item.elCount >= 1, `missing element for ${item.tag}`);
    }

    // Default theme is 暖灰 (wireframe-mono)
    const warm = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bg: getComputedStyle(document.body).backgroundColor,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim()
    }));
    assert.equal(warm.theme, 'wireframe-mono');
    assert.equal(warm.bg, 'rgb(250, 249, 245)');
    assert.equal(warm.primary, '#b45f43');

    // Switch to 暮色 (frost-dusk, warm charcoal + terracotta)
    await page.getByRole('button', { name: '暮色' }).click();
    const dusk = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bg: getComputedStyle(document.body).backgroundColor,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim()
    }));
    assert.equal(dusk.theme, 'frost-dusk');
    assert.equal(dusk.bg, 'rgb(23, 23, 21)');
    assert.equal(dusk.primary, '#d48466');

    // Search filter narrows visible cards
    const searchInput = page.locator('#catalog-search').getByRole('searchbox');
    await searchInput.fill('gpc-corners');
    assert.equal(await page.locator('article.card[data-control]:not([hidden])').count(), 1);
    await searchInput.fill('');
    assert.equal(await page.locator('article.card[data-control]:not([hidden])').count(), 48);

    // Disabled toggle propagates across cards
    await page.getByRole('button', { name: '禁用态' }).click();
    assert.equal(await page.locator('[data-control="gpc-stroke"] gpc-stroke button.alpha').isDisabled(), true);
    await page.getByRole('button', { name: '禁用态' }).click();
    assert.equal(await page.locator('[data-control="gpc-stroke"] gpc-stroke button.alpha').isDisabled(), false);

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
