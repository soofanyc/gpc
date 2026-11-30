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

test('gpc-section 折叠交互、actions 插槽点击隔离与方案 A 复位', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/inspector.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-section');
      const host = document.createElement('div');
      host.id = 'sec-host';
      host.style.width = '300px';
      document.body.prepend(host);

      const sec = document.createElement('gpc-section');
      sec.id = 'sec-1';
      sec.setAttribute('label', '外观');
      sec.setAttribute('open', '');
      window.__secEvents = [];

      const actionBtn = document.createElement('button');
      actionBtn.slot = 'actions';
      actionBtn.id = 'sec-add';
      actionBtn.textContent = '+';
      actionBtn.addEventListener('click', () => window.__secEvents.push('add'));

      const body = document.createElement('div');
      body.id = 'sec-content';
      body.textContent = '分组正文内容';

      sec.append(actionBtn, body);
      sec.config = {
        label: '外观',
        count: 2,
        onToggle: (open) => window.__secEvents.push('toggle:' + open),
        onReset: () => window.__secEvents.push('reset')
      };
      host.append(sec);
    });

    const sec = page.locator('#sec-1');
    const toggle = sec.getByRole('button', { name: '外观 2', exact: true });
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('#sec-content').isVisible(), true);

    // Expanded header keeps transparent background (no full-bar highlight fill)
    const headerBg = await toggle.evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(headerBg, 'rgba(0, 0, 0, 0)');

    // Focusing body content must not leak --gpc-reset-reveal into child controls
    const leakedReveal = await sec.evaluate((el) => {
      const inp = document.createElement('input');
      el.append(inp);
      inp.focus();
      const val = getComputedStyle(el).getPropertyValue('--gpc-reset-reveal').trim();
      inp.remove();
      return val;
    });
    assert.equal(leakedReveal, '0');

    // Clicking slotted action must not collapse the section
    await page.locator('#sec-add').click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');

    // Toggle collapses and re-opens
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#sec-content').isVisible(), false);
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');

    // Reset button triggers Plan A callback
    await sec.getByRole('button', { name: '外观，自动（默认）' }).click();

    assert.deepEqual(await page.evaluate(() => window.__secEvents), ['add', 'toggle:false', 'toggle:true', 'reset']);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('gpc-corners 单行圆角、2×2 四角弹层、联动切换与 focusCorner 聚焦', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/composite.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-corners');
      const host = document.createElement('div');
      host.id = 'corners-host';
      host.style.width = '300px';
      document.body.prepend(host);

      const el = document.createElement('gpc-corners');
      el.id = 'corners-1';
      host.append(el);

      const state = (window.__cornersState = {
        linked: true,
        all: 8,
        corners: { 'top-left': 8, 'top-right': 8, 'bottom-left': 8, 'bottom-right': 8 }
      });
      function sync() {
        el.config = {
          target: 'box-1',
          label: '圆角',
          linked: state.linked,
          onToggleLinked: (next) => {
            state.linked = next;
            sync();
          },
          all: {
            label: '圆角',
            value: state.all,
            onChange: (v) => {
              state.all = v;
              for (const k of Object.keys(state.corners)) state.corners[k] = v;
              sync();
            }
          },
          corners: [
            ['top-left', '左上'],
            ['top-right', '右上'],
            ['bottom-left', '左下'],
            ['bottom-right', '右下']
          ].map(([key, label]) => ({
            key,
            label,
            value: state.corners[key],
            onChange: (v) => {
              state.corners[key] = v;
              state.linked = false;
              sync();
            }
          }))
        };
      }
      sync();
    });

    const corners = page.locator('#corners-1');
    const allInput = corners.getByRole('spinbutton', { name: '圆角', exact: true });
    await allInput.fill('12');
    await allInput.press('Enter');
    assert.equal(await page.evaluate(() => window.__cornersState.corners['bottom-right']), 12);

    // Open 2x2 popover and edit one corner
    await corners.getByRole('button', { name: '编辑四角圆角' }).click();
    const pop = corners.locator('.corners-popover');
    await pop.waitFor({ state: 'visible' });

    const tl = pop.getByRole('spinbutton', { name: '左上', exact: true });
    await tl.fill('20');
    await tl.press('Enter');
    assert.deepEqual(await page.evaluate(() => ({
      linked: window.__cornersState.linked,
      tl: window.__cornersState.corners['top-left'],
      tr: window.__cornersState.corners['top-right']
    })), { linked: false, tl: 20, tr: 12 });

    // Esc closes popover
    await page.keyboard.press('Escape');
    await pop.waitFor({ state: 'hidden' });

    // Unlinked summary reflects per-corner values
    assert.match(await corners.locator('.summary-btn').innerText(), /20\/12\/12\/12/);

    // focusCorner re-opens popover and focuses bottom-right input
    await corners.evaluate((el) => el.focusCorner('bottom-right'));
    await pop.waitFor({ state: 'visible' });
    const focusedLabel = await corners.evaluate((el) => el.shadowRoot.activeElement?.shadowRoot?.activeElement?.getAttribute('aria-label'));
    assert.equal(focusedLabel, '右下');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('gpc-stroke 多边弹层 + focusWidth 聚焦、gpc-color 槽位一体胶囊与 prefix/unit 自动隐藏', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/composite.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-stroke');
      await customElements.whenDefined('gpc-color');
      await customElements.whenDefined('gpc-text');
      await customElements.whenDefined('gpc-segments');

      const host = document.createElement('div');
      host.id = 'bundle-host';
      host.style.cssText = 'display:grid;gap:12px;width:300px;';
      document.body.prepend(host);

      // 1. Multi-edge gpc-stroke with slotted color-value
      const stroke = document.createElement('gpc-stroke');
      stroke.id = 'stroke-multi';
      const colorInput = document.createElement('input');
      colorInput.slot = 'color-value';
      colorInput.setAttribute('aria-label', '边框色文本');
      colorInput.value = '#336699';
      stroke.append(colorInput);
      const previews = (window.__edgePreviews = []);
      stroke.config = {
        target: 'node-1',
        width: {
          edges: [
            { side: '上', label: '上边框线宽', property: 'border-top-width', value: '2px', onPreview: (v) => previews.push('top:' + v) },
            { side: '右', label: '右边框线宽', property: 'border-right-width', value: '0px', onPreview: (v) => previews.push('right:' + v) },
            { side: '下', label: '下边框线宽', property: 'border-bottom-width', value: '2px', onPreview: (v) => previews.push('bottom:' + v) },
            { side: '左', label: '左边框线宽', property: 'border-left-width', value: '0px', onPreview: (v) => previews.push('left:' + v) }
          ]
        },
        line: { value: 'solid', onChange: () => {} },
        color: { value: '#336699', swatchOnly: true, onChange: () => {} }
      };

      // 2. gpc-color unified pill via slot="value"
      const color = document.createElement('gpc-color');
      color.id = 'color-slotted';
      const valInput = document.createElement('input');
      valInput.slot = 'value';
      valInput.setAttribute('aria-label', '文字色值');
      valInput.value = 'var(--ink)';
      color.append(valInput);
      color.config = { label: '文字色', value: '#224466', swatchOnly: true, onChange: () => {} };

      // 3. gpc-text prefix + auto-hiding unit
      const txt = document.createElement('gpc-text');
      txt.id = 'text-unit';
      txt.config = { label: '宽度', prefix: 'W', unit: 'px', value: '120', onChange: () => {} };

      // 4. gpc-segments with icon + compact
      const seg = document.createElement('gpc-segments');
      seg.id = 'seg-icon';
      seg.setAttribute('compact', '');
      seg.config = {
        label: '对齐',
        value: 'left',
        options: [
          { value: 'left', label: '左', icon: '⫷' },
          { value: 'center', label: '中', icon: '⫶' },
          { value: 'right', label: '右', icon: '⫸' }
        ],
        onChange: () => {}
      };

      host.append(stroke, color, txt, seg);
    });

    // gpc-stroke multi-edge summary & focusWidth auto-opens popover
    const stroke = page.locator('#stroke-multi');
    assert.match(await stroke.locator('.edges-trigger .summary').innerText(), /2\/0\/2\/0/);
    assert.equal(await stroke.locator('.color-shell.slotted').count(), 1);
    await stroke.evaluate((el) => el.focusWidth('border-right-width'));
    const edgePop = stroke.locator('.edges-popover');
    await edgePop.waitFor({ state: 'visible' });
    const focusedProp = await stroke.evaluate((el) => el.shadowRoot.activeElement?.dataset?.property);
    assert.equal(focusedProp, 'border-right-width');
    await stroke.locator('input[data-property="border-right-width"]').fill('4px');
    assert.equal(await page.evaluate(() => window.__edgePreviews.includes('right:4px')), true);
    await page.keyboard.press('Escape');
    await edgePop.waitFor({ state: 'hidden' });

    // gpc-color slot="value" embeds slotted input without duplicate built-in input
    const color = page.locator('#color-slotted');
    assert.equal(await color.evaluate((el) => el.shadowRoot.querySelectorAll('input').length), 0);
    assert.equal(await color.locator('input[slot="value"]').inputValue(), 'var(--ink)');

    // gpc-text prefix + unit hides when value is 'auto' or already has unit
    const txt = page.locator('#text-unit');
    assert.equal(await txt.locator('.prefix').textContent(), 'W');
    assert.equal(await txt.locator('.unit').textContent(), 'px');
    const txtInput = txt.getByRole('textbox', { name: '宽度' });
    await txtInput.fill('auto');
    assert.equal(await txt.locator('.unit').count(), 0);
    await txtInput.fill('50%');
    assert.equal(await txt.locator('.unit').count(), 0);
    await txtInput.fill('64');
    assert.equal(await txt.locator('.unit').textContent(), 'px');

    // gpc-segments frameless track & icons
    const seg = page.locator('#seg-icon');
    assert.equal(await seg.locator('.seg-icon').count(), 3);
    assert.equal(await seg.locator('.segments').evaluate((el) => getComputedStyle(el).borderTopWidth), '0px');

    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
