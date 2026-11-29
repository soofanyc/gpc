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

test('字体族选择支持悬停预览与 Esc 撤回、点选预设、自定义字体栈校验与单项还原', async () => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 820 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`${url}/examples/inputs.html`, { waitUntil: 'networkidle' });
    const control = page.locator('gpc-font-family').first();
    const trigger = control.locator('button.trigger');
    const chart = page.locator('#chart');

    const initialFamily = await chart.evaluate((el) => el.style.fontFamily);
    assert.match(initialFamily, /PingFang SC/);

    // Open popover, hover monospace preset to preview, then Esc to cancel preview
    await trigger.click();
    const dialog = control.getByRole('dialog');
    await dialog.waitFor({ state: 'visible' });
    const monoOption = control.getByRole('option', { name: /等宽数字/ });
    await monoOption.hover();
    assert.equal(await chart.evaluate((el) => el.style.fontFamily), 'monospace');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await chart.evaluate((el) => el.style.fontFamily), initialFamily);

    // Select a preset and confirm commit + persistence
    await trigger.click();
    await monoOption.click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await chart.evaluate((el) => el.style.fontFamily), 'monospace');
    assert.match(await page.locator('#current').textContent(), /"默认字体": "monospace"/);

    // Enter custom font stack via search input + Enter
    await trigger.click();
    const search = control.getByRole('textbox', { name: '搜索或输入字体栈' });
    await search.fill('"Fira Code", monospace');
    await search.press('Enter');
    await dialog.waitFor({ state: 'hidden' });
    assert.match(await chart.evaluate((el) => el.style.fontFamily), /Fira Code/);

    // Reopen popover: custom current stack appears at the top
    await trigger.click();
    await control.getByRole('option', { name: /Fira Code/ }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    // Reset restores initial author font stack
    await control.getByRole('button', { name: /默认字体，自动/ }).click();
    assert.equal(await chart.evaluate((el) => el.style.fontFamily), initialFamily);

    // Validation rejection stays open and shows alert
    await page.evaluate(() => {
      const el = document.querySelector('gpc-font-family');
      el.config = {
        ...el.config,
        validate: (v) => (/[;{}]/.test(v) ? '字体名不能包含分号或大括号。' : '')
      };
    });
    await trigger.click();
    await search.fill('Arial; color: red');
    await control.getByRole('button', { name: '应用', exact: true }).click();
    assert.match(await control.getByRole('alert').innerText(), /不能包含分号/);
    assert.equal(await dialog.isVisible(), true);

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
