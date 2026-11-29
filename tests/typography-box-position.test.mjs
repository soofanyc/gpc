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

test('gpc-typography 组合渲染、按子集裁剪、独立方案 A 复位与系统默认字体占位', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 760 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/inputs.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'typo-host';
      host.style.width = '340px';
      document.body.prepend(host);
      const typo = document.createElement('gpc-typography');
      host.append(typo);

      const defaults = {
        fontFamily: '',
        fontSize: 18,
        color: '#464646',
        fontWeight: 'bold',
        fontStyle: 'normal'
      };
      const overrides = {};
      window.__typoState = { overrides, previews: [] };
      function sync() {
        const eff = (k) => (Object.hasOwn(overrides, k) ? overrides[k] : defaults[k]);
        const resetOf = (k) => (Object.hasOwn(overrides, k) ? () => { delete overrides[k]; sync(); } : undefined);
        typo.config = {
          target: 'title-main',
          fontFamily: {
            value: eff('fontFamily'),
            onPreview: (v) => window.__typoState.previews.push(v),
            onChange: (v) => { overrides.fontFamily = v; sync(); },
            onReset: resetOf('fontFamily'),
            resetAriaLabel: '字体，还原原稿'
          },
          fontSize: {
            value: eff('fontSize'),
            onChange: (v) => { overrides.fontSize = v; sync(); },
            onReset: resetOf('fontSize'),
            resetAriaLabel: '字号，还原原稿'
          },
          color: {
            value: eff('color'),
            onChange: (v) => { overrides.color = v; sync(); },
            onReset: resetOf('color'),
            resetAriaLabel: '文字颜色，还原原稿'
          },
          fontWeight: {
            value: String(eff('fontWeight')),
            onChange: (v) => { overrides.fontWeight = /^\d+$/.test(v) ? Number(v) : v; sync(); },
            onReset: resetOf('fontWeight'),
            resetAriaLabel: '字重，还原原稿'
          },
          fontStyle: {
            value: eff('fontStyle'),
            onChange: (v) => { overrides.fontStyle = v; sync(); },
            onReset: resetOf('fontStyle'),
            resetAriaLabel: '字形，还原原稿'
          }
        };
      }
      window.__setSubset = () => {
        typo.config = {
          target: 'subset',
          fontSize: { value: 14, onChange() {} },
          color: { value: '#333333', onChange() {} }
        };
      };
      sync();
    });

    const typo = page.locator('#typo-host gpc-typography');
    // Empty fontFamily displays friendly '系统默认' rather than '跟随默认文字'
    assert.match(await typo.locator('gpc-font-family button.trigger').innerText(), /系统默认/);
    assert.equal(await typo.locator('gpc-reset').count(), 0);

    // Edit fontSize, fontStyle, fontWeight independently
    const sizeInput = typo.getByRole('spinbutton', { name: '字号', exact: true });
    await sizeInput.fill('22.5');
    await sizeInput.press('Enter');
    await typo.getByRole('radio', { name: '斜体', exact: true }).check();
    await typo.getByRole('combobox', { name: '字重', exact: true }).selectOption('normal');

    assert.deepEqual(await page.evaluate(() => window.__typoState.overrides), {
      fontSize: 22.5,
      fontStyle: 'italic',
      fontWeight: 'normal'
    });

    // Resetting fontSize keeps fontStyle and fontWeight intact
    await typo.getByRole('button', { name: '字号，还原原稿', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__typoState.overrides), {
      fontStyle: 'italic',
      fontWeight: 'normal'
    });
    assert.equal(await sizeInput.inputValue(), '18');

    // Dynamic subset mode renders only configured sub-fields
    await page.evaluate(() => window.__setSubset());
    assert.equal(await typo.locator('gpc-font-family').count(), 0);
    assert.equal(await typo.locator('gpc-select').count(), 0);
    assert.equal(await typo.locator('gpc-segments').count(), 0);
    assert.equal(await typo.locator('gpc-number').count(), 1);
    assert.equal(await typo.locator('gpc-color').count(), 1);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('gpc-box-position 3×3 九宫格锚点、方案 A 复位、折叠四边精确边距与紧凑模式', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 760 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/composite.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'box-host';
      host.style.width = '340px';
      document.body.prepend(host);
      const box = document.createElement('gpc-box-position');
      host.append(box);

      const state = { left: 8, top: 4, right: undefined, bottom: undefined };
      const overrides = {};
      window.__boxState = { overrides };
      const parseEdge = (raw) => (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? Number(raw) : raw);
      function sync(compact = false) {
        const eff = (k) => (Object.hasOwn(overrides, k) ? overrides[k] : state[k]);
        const hVal = eff('right') != null && eff('right') !== 'auto' ? 'right' : eff('left') === 'center' ? 'center' : 'left';
        const vVal = eff('bottom') != null && eff('bottom') !== 'auto' ? 'bottom' : eff('top') === 'middle' ? 'middle' : 'top';
        const hasAny = ['left', 'top', 'right', 'bottom'].some((k) => Object.hasOwn(overrides, k));
        const edgeCfg = (k, label) => ({
          label,
          value: eff(k),
          parse: parseEdge,
          onChange: (v) => { overrides[k] = v; sync(compact); },
          onReset: Object.hasOwn(overrides, k) ? () => { delete overrides[k]; sync(compact); } : undefined,
          resetAriaLabel: label + '，还原原稿'
        });
        box.config = {
          target: 'title-box',
          label: '标题位置',
          compact,
          value: { horizontal: hVal, vertical: vVal },
          summary: `left:${eff('left') ?? 'auto'} top:${eff('top') ?? 'auto'}`,
          onChange: ({ horizontal, vertical }) => {
            delete overrides.left; delete overrides.right; delete overrides.top; delete overrides.bottom;
            if (horizontal === 'center') overrides.left = 'center';
            else if (horizontal === 'right') { overrides.right = 8; overrides.left = 'auto'; }
            else overrides.left = 8;
            if (vertical === 'middle') overrides.top = 'middle';
            else if (vertical === 'bottom') { overrides.bottom = 4; overrides.top = 'auto'; }
            else overrides.top = 4;
            sync(compact);
          },
          onReset: hasAny
            ? () => {
                delete overrides.left; delete overrides.right; delete overrides.top; delete overrides.bottom;
                sync(compact);
              }
            : undefined,
          resetAriaLabel: '标题位置，还原原稿',
          edges: {
            left: edgeCfg('left', '左侧'),
            top: edgeCfg('top', '顶部'),
            right: edgeCfg('right', '右侧'),
            bottom: edgeCfg('bottom', '底部')
          }
        };
      }
      window.__setCompact = () => sync(true);
      sync(false);
    });

    const box = page.locator('#box-host gpc-box-position');
    assert.equal(await box.locator('[data-part="matrix"] button').count(), 9);
    assert.equal(await box.getByRole('button', { name: '左上', exact: true }).getAttribute('aria-pressed'), 'true');

    // Single click on bottom-right writes both horizontal and vertical anchors atomically
    await box.getByRole('button', { name: '右下', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__boxState.overrides), { right: 8, left: 'auto', bottom: 4, top: 'auto' });
    assert.equal(await box.getByRole('button', { name: '右下', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await box.locator('[data-part="readout"]').textContent(), '右下角');
    assert.equal(await box.locator('details.edges summary .edge-dot').count(), 1);

    // Expand edges drawer and enter percentage value on top
    await box.locator('details.edges summary').click();
    const topInput = box.getByRole('textbox', { name: '顶部', exact: true });
    await topInput.fill('12.5%');
    await topInput.press('Enter');
    assert.equal((await page.evaluate(() => window.__boxState.overrides)).top, '12.5%');

    // Single-edge reset keeps other overrides intact
    await box.getByRole('button', { name: '顶部，还原原稿', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__boxState.overrides), { right: 8, left: 'auto', bottom: 4 });

    // Whole-position Plan A reset clears all 4 edges
    await box.getByRole('button', { name: '标题位置，还原原稿', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__boxState.overrides), {});
    assert.equal(await box.getByRole('button', { name: '左上', exact: true }).getAttribute('aria-pressed'), 'true');

    // Compact mode renders single-row 9-point matrix without edges drawer
    await page.evaluate(() => window.__setCompact());
    assert.equal(await box.locator('details.edges').count(), 0);
    assert.equal(await box.locator('.anchor-card.compact').count(), 1);
    assert.equal(await box.locator('[data-part="matrix"] button').count(), 9);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
