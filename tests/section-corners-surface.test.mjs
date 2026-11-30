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

    // Toggling back to linked closes popover and focusCorner('all') focuses unified input without reopening
    await pop.getByRole('button', { name: '四角独立' }).click();
    await pop.waitFor({ state: 'hidden' });
    await corners.evaluate((el) => el.focusCorner('all'));
    assert.equal(await pop.isVisible(), false);
    const allFocused = await corners.evaluate((el) => el.shadowRoot.activeElement?.shadowRoot?.activeElement?.getAttribute('aria-label'));
    assert.equal(allFocused, '圆角');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('gpc-typed-value 数字加单位切换（px/%）与 gpc-corners 预设及单位组合', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/composite.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-typed-value');
      await customElements.whenDefined('gpc-corners');

      const host = document.createElement('div');
      host.id = 'nu-host';
      host.style.cssText = 'display:grid;gap:14px;width:300px;';
      document.body.prepend(host);

      const nu = document.createElement('gpc-typed-value');
      nu.id = 'nu-bar-width';
      const nuState = (window.__nuState = { scope: 'bar-1', value: 160, events: [] });
      function syncNu() {
        nu.config = {
          scope: nuState.scope,
          label: '柱宽',
          format: 'number-unit',
          units: [
            { value: 'px', label: 'px', asNumber: true, min: 0 },
            { value: '%', label: '%', min: 0, max: 100 }
          ],
          value: nuState.value,
          showType: true,
          onChange: (v) => {
            nuState.value = v;
            nuState.events.push(['change', v]);
            syncNu();
          },
          onReset:
            nuState.value !== undefined
              ? () => {
                  nuState.value = undefined;
                  nuState.events.push(['reset', undefined]);
                  syncNu();
                }
              : undefined
        };
      }
      syncNu();

      const corners = document.createElement('gpc-corners');
      corners.id = 'corners-presets';
      const cState = (window.__cPresetState = {
        linked: true,
        all: '8px',
        corners: { 'top-left': '8px', 'top-right': '8px', 'bottom-left': '8px', 'bottom-right': '8px' }
      });
      const cornerUnits = ['px', '%'];
      function syncCorners() {
        corners.config = {
          target: 'card-1',
          label: '卡片圆角',
          linked: cState.linked,
          onToggleLinked: (next) => {
            cState.linked = next;
            syncCorners();
          },
          presets: [
            {
              label: '顶圆角',
              active: !cState.linked && cState.corners['top-left'] === '6px' && cState.corners['bottom-left'] === '0px',
              onSelect: () => {
                cState.linked = false;
                cState.corners = { 'top-left': '6px', 'top-right': '6px', 'bottom-left': '0px', 'bottom-right': '0px' };
                syncCorners();
              }
            },
            {
              label: '全圆',
              active: cState.linked && cState.all === '50%',
              onSelect: () => {
                cState.linked = true;
                cState.all = '50%';
                for (const k of Object.keys(cState.corners)) cState.corners[k] = '50%';
                syncCorners();
              }
            }
          ],
          all: {
            label: '卡片圆角',
            format: 'number-unit',
            units: cornerUnits,
            value: cState.all,
            onChange: (v) => {
              cState.all = v ?? '0px';
              for (const k of Object.keys(cState.corners)) cState.corners[k] = cState.all;
              syncCorners();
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
            format: 'number-unit',
            units: cornerUnits,
            value: cState.corners[key],
            onChange: (v) => {
              cState.corners[key] = v ?? '0px';
              cState.linked = false;
              syncCorners();
            }
          }))
        };
      }
      syncCorners();

      host.append(nu, corners);
    });

    const nu = page.locator('#nu-bar-width');
    const nuInput = nu.getByRole('spinbutton', { name: '柱宽', exact: true });
    assert.equal(await nuInput.inputValue(), '160');
    assert.equal(await nu.getByRole('button', { name: '柱宽单位 px', exact: true }).getAttribute('aria-pressed'), 'true');

    // Switching 160px -> % clamps to max 100 and emits string '100%'
    await nu.getByRole('button', { name: '柱宽单位 %', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__nuState.value), '100%');
    assert.equal(await nuInput.inputValue(), '100');

    // Typing '28px' directly switches unit back to px and emits JS number 28
    await nuInput.fill('28px');
    await nuInput.press('Enter');
    assert.strictEqual(await page.evaluate(() => window.__nuState.value), 28);
    assert.equal(await nu.getByRole('button', { name: '柱宽单位 px', exact: true }).getAttribute('aria-pressed'), 'true');

    // ArrowUp + Shift steps by 10 -> 38
    await nuInput.focus();
    await nuInput.press('Shift+ArrowUp');
    assert.strictEqual(await page.evaluate(() => window.__nuState.value), 38);

    // Out-of-range value shows error and Escape cancels draft
    await nuInput.fill('-5');
    await nuInput.press('Enter');
    assert.match(await nu.getByRole('alert').innerText(), /不能小于/);
    await nuInput.press('Escape');
    assert.equal(await nuInput.inputValue(), '38');

    // Plan A reset clears to undefined, then switching unit while empty keeps empty & prepares '%'
    await nu.getByRole('button', { name: '柱宽，自动（默认）', exact: true }).click();
    assert.strictEqual(await page.evaluate(() => window.__nuState.value), undefined);
    await nu.getByRole('button', { name: '柱宽单位 %', exact: true }).click();
    assert.strictEqual(await page.evaluate(() => window.__nuState.value), undefined);
    await nuInput.fill('55');
    await nuInput.press('Enter');
    assert.strictEqual(await page.evaluate(() => window.__nuState.value), '55%');

    // gpc-corners with number-unit + presets inside popover
    const cp = page.locator('#corners-presets');
    await cp.getByRole('button', { name: '卡片圆角单位 %', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__cPresetState.all), '8%');

    await cp.getByRole('button', { name: '编辑四角圆角', exact: true }).click();
    const pop = cp.locator('.corners-popover');
    await pop.waitFor({ state: 'visible' });
    await pop.getByRole('button', { name: '顶圆角', exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.__cPresetState.corners), {
      'top-left': '6px',
      'top-right': '6px',
      'bottom-left': '0px',
      'bottom-right': '0px'
    });
    assert.match(await cp.locator('.summary-btn').innerText(), /6\/6\/0\/0/);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('gpc-corners 与 gpc-typed-value 边界回归：top-left 聚焦、点外部提交/保错、多单位 select 单次提交与摘要压缩', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/examples/composite.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-typed-value');
      await customElements.whenDefined('gpc-corners');

      const host = document.createElement('div');
      host.id = 'edge-host';
      host.style.cssText = 'display:grid;gap:14px;width:320px;';
      document.body.prepend(host);

      // 1. gpc-corners with format:'number', linked=true, all.onReset + corners.onReset
      const corners = document.createElement('gpc-corners');
      corners.id = 'corners-edge';
      const cState = (window.__edgeCorners = {
        linked: true,
        all: undefined,
        corners: { 'top-left': 8, 'top-right': 8, 'bottom-left': 8, 'bottom-right': 8 }
      });
      function syncCorners() {
        corners.config = {
          target: 'edge-1',
          label: '圆角',
          format: 'number',
          linked: cState.linked,
          onToggleLinked: (next) => {
            cState.linked = next;
            syncCorners();
          },
          all: {
            label: '圆角',
            value: cState.all,
            onReset: () => {},
            onChange: (v) => {
              cState.all = v;
              syncCorners();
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
            value: cState.corners[key],
            onReset: () => {},
            onChange: (v) => {
              cState.corners[key] = v;
              cState.linked = false;
              syncCorners();
            }
          }))
        };
      }
      syncCorners();

      // 2. gpc-corners with 3 units + % summary compression
      const cornersUnits = document.createElement('gpc-corners');
      cornersUnits.id = 'corners-units';
      cornersUnits.config = {
        target: 'edge-2',
        label: '比例圆角',
        linked: false,
        all: { label: '比例圆角', units: ['px', '%', 'rem'], value: '10%' },
        corners: [
          { key: 'top-left', label: '左上', units: ['px', '%', 'rem'], value: '10%' },
          { key: 'top-right', label: '右上', units: ['px', '%', 'rem'], value: '20%' },
          { key: 'bottom-left', label: '左下', units: ['px', '%', 'rem'], value: '10%' },
          { key: 'bottom-right', label: '右下', units: ['px', '%', 'rem'], value: '20%' }
        ]
      };

      // 3. gpc-corners nativeInput error-all check
      const cornersNative = document.createElement('gpc-corners');
      cornersNative.id = 'corners-native';
      cornersNative.config = {
        target: 'edge-3',
        linked: true,
        all: { property: 'border-radius', value: 'bad', error: '无效圆角', onPreview: () => {} },
        corners: []
      };

      // 3b. gpc-corners plain-text gpc-typed-value -> gpc-text (nested Shadow DOM)
      const cornersText = document.createElement('gpc-corners');
      cornersText.id = 'corners-text';
      const ctState = (window.__ctState = { tl: '8px' });
      function syncTextCorners() {
        cornersText.config = {
          target: 'edge-3b',
          label: '文本圆角',
          linked: false,
          all: { label: '文本圆角', value: '8px' },
          corners: [
            {
              key: 'top-left',
              label: '左上',
              value: ctState.tl,
              validate: (v) => (!v || /^\d+px$/.test(v) ? '' : '请输入像素值'),
              onChange: (v) => {
                ctState.tl = v;
                syncTextCorners();
              }
            },
            { key: 'top-right', label: '右上', value: '8px' },
            { key: 'bottom-left', label: '左下', value: '8px' },
            { key: 'bottom-right', label: '右下', value: '8px' }
          ]
        };
      }
      syncTextCorners();

      // 4. gpc-typed-value with > 3 units (<select>), convertUnit returning NaN, and unlabeled caption omission
      const multi = document.createElement('gpc-typed-value');
      multi.id = 'nu-multi';
      const mState = (window.__multiState = { value: '10px', changes: [] });
      function syncMulti() {
        multi.config = {
          format: 'number-unit',
          units: ['px', '%', 'em', 'rem'],
          value: mState.value,
          convertUnit: (n, _from, to) => (to === 'em' ? Number.NaN : n),
          onChange: (v) => {
            mState.value = v;
            mState.changes.push(v);
            syncMulti();
          }
        };
      }
      syncMulti();

      const outside = document.createElement('button');
      outside.id = 'outside-btn';
      outside.textContent = '外部区域';
      outside.style.cssText = 'position:fixed;top:16px;right:16px;';
      host.append(corners, cornersUnits, cornersNative, cornersText, multi, outside);
    });

    // 1a. No false active dot when linked + all.onReset + equal corners; format:'number' keeps gpc-number even for undefined
    const corners = page.locator('#corners-edge');
    assert.equal(await corners.locator('.corners-trigger .dot').count(), 0);
    assert.equal(await corners.locator('.main gpc-number').count(), 1);

    // 1b. focusCorner('top-left') focuses popover's 左上 (NOT unified input!)
    await corners.evaluate((el) => el.focusCorner('top-left'));
    const pop = corners.locator('.corners-popover');
    await pop.waitFor({ state: 'visible' });
    const tlFocused = await corners.evaluate((el) => el.shadowRoot.activeElement?.shadowRoot?.activeElement?.getAttribute('aria-label'));
    assert.equal(tlFocused, '左上');

    // 1c. Invalid draft + outside click keeps popover open with visible error
    const tlInput = pop.getByRole('spinbutton', { name: '左上', exact: true });
    await tlInput.fill('-5');
    await page.locator('#outside-btn').click();
    assert.equal(await pop.isVisible(), true);
    assert.equal(await pop.locator('gpc-number[data-corner="top-left"]').evaluate((el) => Boolean(el.error)), true);

    // 1d. Valid draft + outside click commits draft and closes popover
    await tlInput.fill('16');
    await page.locator('#outside-btn').click();
    await pop.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => window.__edgeCorners.corners['top-left']), 16);

    // 1e. Toggling back to linked closes popover and returns focus to trigger
    await corners.getByRole('button', { name: '编辑四角圆角' }).click();
    await pop.waitFor({ state: 'visible' });
    await pop.getByRole('button', { name: '四角独立' }).click();
    await pop.waitFor({ state: 'hidden' });
    const triggerFocused = await corners.evaluate((el) => el.shadowRoot.activeElement?.classList.contains('corners-trigger'));
    assert.equal(triggerFocused, true);

    // 2. Same-unit % summary compresses to 10/20/10/20%, popover has .has-units (296px), 3-unit corners use <select>
    const cu = page.locator('#corners-units');
    assert.match(await cu.locator('.summary-btn').innerText(), /10\/20\/10\/20%/);
    await cu.getByRole('button', { name: '编辑四角圆角' }).click();
    const cuPop = cu.locator('.corners-popover');
    await cuPop.waitFor({ state: 'visible' });
    assert.equal(await cuPop.evaluate((el) => el.classList.contains('has-units')), true);
    assert.equal(await cuPop.locator('gpc-typed-value[data-corner="top-left"]').evaluate((el) => Boolean(el.shadowRoot.querySelector('select.nu-unit-select'))), true);
    await page.keyboard.press('Escape');

    // 3. Unified nativeInput aria-describedby matches #error-all
    const cn = page.locator('#corners-native');
    assert.equal(await cn.locator('input.corner-input').getAttribute('aria-describedby'), 'error-all');
    assert.equal(await cn.locator('#error-all').count(), 1);

    // 3b. Plain-text gpc-typed-value -> gpc-text (2-level Shadow DOM): focusCorner, invalid error keeps popover open, valid draft commits on outside click
    const ct = page.locator('#corners-text');
    await ct.evaluate((el) => el.focusCorner('top-left'));
    const ctPop = ct.locator('.corners-popover');
    await ctPop.waitFor({ state: 'visible' });
    const ctTl = ctPop.getByRole('textbox', { name: '左上', exact: true });
    await ctTl.fill('bad');
    await page.locator('#outside-btn').click();
    assert.equal(await ctPop.isVisible(), true);
    assert.match(await ctPop.getByRole('alert').innerText(), /像素值/);
    await ctTl.fill('14px');
    await page.locator('#outside-btn').click();
    await ctPop.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => window.__ctState.tl), '14px');

    // 4. >3 units <select>: empty caption omitted; draft + select emits ONE onChange; invalid draft shows error; NaN convertUnit falls back
    const multi = page.locator('#nu-multi');
    assert.equal(await multi.locator('.caption').count(), 0);
    const mInput = multi.locator('.nu-input');
    await mInput.fill('20');
    await multi.locator('select.nu-unit-select').selectOption('rem');
    assert.deepEqual(await page.evaluate(() => window.__multiState.changes), ['20rem']);

    // convertUnit returning NaN falls back to current numeric value (20) -> '20em'
    await multi.locator('select.nu-unit-select').selectOption('em');
    assert.deepEqual(await page.evaluate(() => window.__multiState.changes), ['20rem', '20em']);

    // Invalid draft + unit switch shows error message
    await mInput.fill('abc');
    await multi.locator('select.nu-unit-select').selectOption('px');
    assert.match(await multi.getByRole('alert').innerText(), /有效数字/);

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
