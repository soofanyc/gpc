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

test('gpc-slider previews on drag/input, commits on Enter/blur, cancels on Esc/out-of-range, resets via gpc-reset, and handles scope switch', async () => {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.route(`${url}/slider-fixture.html`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8" /></head>
<body style="padding:20px;font-family:system-ui">
  <gpc-slider id="blur"></gpc-slider>
  <gpc-slider id="compact-brightness" compact></gpc-slider>
  <script type="module" src="${url}/dist/index.js"></script>
</body>
</html>`
      });
    });

    await page.goto(`${url}/slider-fixture.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-slider');
      window.__log = [];
      let scope = 'card-1';
      let blurVal = 8;
      let brightVal = 120;
      const sync = () => {
        document.getElementById('blur').config = {
          scope,
          label: '背景模糊',
          value: blurVal,
          min: 0,
          max: 24,
          step: 1,
          unit: 'px',
          defaultValue: 0,
          onPreview: (v) => window.__log.push(['preview', v]),
          onChange: (v) => {
            blurVal = v;
            window.__log.push(['change', v]);
            sync();
          },
          onCancel: (msg) => window.__log.push(['cancel', msg || '']),
          onReset: blurVal !== 0
            ? () => {
                blurVal = 0;
                window.__log.push(['reset', 0]);
                sync();
              }
            : undefined
        };
        document.getElementById('compact-brightness').config = {
          scope,
          label: '亮度',
          value: brightVal,
          min: 0,
          max: 200,
          step: 1,
          unit: '%',
          defaultValue: 100,
          onPreview: (v) => window.__log.push(['b-preview', v]),
          onChange: (v) => {
            brightVal = v;
            window.__log.push(['b-change', v]);
            sync();
          }
        };
      };
      window.__switchScope = (nextScope, nextBlur) => {
        scope = nextScope;
        blurVal = nextBlur;
        sync();
      };
      sync();
    });

    const blur = page.locator('#blur');
    const range = blur.locator('input[type="range"]');
    const num = blur.locator('input[type="number"]');

    // Range drag previews then commits
    await range.evaluate((el) => {
      el.value = '16';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    assert.equal(await num.inputValue(), '16');
    let log = await page.evaluate(() => window.__log);
    assert.deepEqual(log.slice(-2), [['preview', 16], ['change', 16]]);

    // Numeric input preview + Escape cancel restores committed value
    await num.fill('20');
    await num.press('Escape');
    assert.equal(await num.inputValue(), '16');
    log = await page.evaluate(() => window.__log);
    assert.deepEqual(log.at(-1), ['cancel', '']);

    // Out-of-range blur triggers onCancel with error message and restores value
    await num.fill('99');
    await num.blur();
    assert.equal(await num.inputValue(), '16');
    log = await page.evaluate(() => window.__log);
    assert.equal(log.at(-1)[0], 'cancel');
    assert.match(log.at(-1)[1], /0–24/);

    // Enter commits valid numeric value
    await num.fill('12');
    await num.press('Enter');
    assert.equal(await num.inputValue(), '12');
    assert.equal(await range.inputValue(), '12');

    // gpc-reset restores default
    await blur.locator('gpc-reset').getByRole('button').click();
    assert.equal(await num.inputValue(), '0');
    assert.equal(await blur.locator('gpc-reset').count(), 0);

    // Compact slider places caption and slider row on one horizontal line
    const compact = page.locator('#compact-brightness');
    const [capBox, rowBox] = await Promise.all([
      compact.locator('div.caption').boundingBox(),
      compact.locator('.slider-row').boundingBox()
    ]);
    assert.ok(capBox.x < rowBox.x && Math.abs(capBox.y - rowBox.y) < 12, 'compact slider caption and row align horizontally');

    // Scope change cancels uncommitted draft
    await num.fill('10');
    await page.evaluate(() => window.__switchScope('card-2', 4));
    assert.equal(await num.inputValue(), '4');
    log = await page.evaluate(() => window.__log);
    assert.deepEqual(log.at(-1), ['cancel', '']);

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
