import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const themeRoot = fileURLToPath(new URL('../node_modules/@glacier/ui-theme/frontend/shared/theme/foundation/', import.meta.url));
const ACTIVE_THEMES = [
  ['wireframe-mono', 'light'],
  ['frost-dusk', 'dark'],
  ['ice-white', 'light'],
  ['canopy-fresh-dew', 'light'],
  ['black-gold', 'dark'],
  ['sakura-milk', 'light'],
  ['glacier-blue', 'light'],
  ['nebula-blue', 'dark']
];

let browser, server, url, themeBundleCss;

before(async () => {
  const files = ['tokens.css', ...ACTIVE_THEMES.map(([id]) => `theme-${id}.css`)];
  const chunks = await Promise.all(files.map((file) => readFile(themeRoot + file, 'utf8')));
  themeBundleCss = chunks.map((css) => css.replace(/@import[^;]+;/g, '')).join('\n');
  server = await serve(0);
  url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});

after(async () => {
  await browser?.close();
  server?.close();
});

test('gpc-* 控件自动桥接 @glacier/ui-theme 八套活跃主题根变量，且显式 --gpc-* 覆盖优先', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.route(`${url}/theme-bridge-blank.html`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html>
<html lang="zh-CN" data-theme="wireframe-mono" data-appearance="light">
<head><meta charset="utf-8" /></head>
<body>
  <div id="host"></div>
  <div id="override" style="--gpc-accent:#0055cc;--gpc-radius:8px;--gpc-action-bg:#114488;--gpc-action-ink:#ffffff;"></div>
  <script type="module" src="${url}/dist/index.js"></script>
</body>
</html>`
      });
    });

    await page.goto(`${url}/theme-bridge-blank.html`, { waitUntil: 'networkidle' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addStyleTag({ content: themeBundleCss });

    await page.evaluate(async () => {
      await customElements.whenDefined('gpc-switch');
      await customElements.whenDefined('gpc-select');
      await customElements.whenDefined('gpc-multiline');
      await customElements.whenDefined('gpc-info-hint');
      await customElements.whenDefined('gpc-number');
      await customElements.whenDefined('gpc-slider');

      const host = document.getElementById('host');
      const sw = document.createElement('gpc-switch');
      sw.id = 'sw';
      sw.config = { label: '启用动画', value: true, onChange: () => {} };

      const sel = document.createElement('gpc-select');
      sel.id = 'sel';
      sel.config = { label: '对齐', value: 'left', options: { left: '左对齐', right: '右对齐' }, onChange: () => {} };

      const multi = document.createElement('gpc-multiline');
      multi.id = 'multi';
      multi.config = { label: '说明', value: 'hello', error: '必填', onDraft: () => {}, apply: { label: '应用', run: () => {} } };

      const hint = document.createElement('gpc-info-hint');
      hint.id = 'hint';
      hint.config = { kind: 'warn', title: '覆盖提示', text: '测试警告色桥接' };

      const num = document.createElement('gpc-number');
      num.id = 'num';
      num.config = { label: '字号', value: 14, onChange: () => {} };

      const slider = document.createElement('gpc-slider');
      slider.id = 'slider';
      slider.config = { label: '背景模糊', value: 8, min: 0, max: 24, unit: 'px', onChange: () => {} };

      host.append(sw, sel, multi, hint, num, slider);

      const ov = document.getElementById('override');
      const ovSw = document.createElement('gpc-switch');
      ovSw.id = 'ov-sw';
      ovSw.config = { label: '覆写开关', value: true, onChange: () => {} };
      const ovNum = document.createElement('gpc-number');
      ovNum.id = 'ov-num';
      ovNum.config = { label: '覆写圆角', value: 12, onChange: () => {} };
      ov.append(ovSw, ovNum);
    });

    await page.locator('#sel .select').click();
    await page.locator('#sel .popover').waitFor({ state: 'visible' });

    for (const [themeId, appearance] of ACTIVE_THEMES) {
      const actual = await page.evaluate(
        ([t, app]) => {
          document.documentElement.dataset.theme = t;
          document.documentElement.dataset.appearance = app;

          const probe = document.createElement('div');
          probe.style.cssText = 'position:fixed;visibility:hidden;';
          document.body.append(probe);
          const resolveColor = (varName) => {
            probe.style.color = `var(${varName})`;
            return getComputedStyle(probe).color;
          };
          const expected = {
            body: resolveColor('--text-body'),
            muted: resolveColor('--text-muted'),
            card: resolveColor('--bg-card'),
            subtle: resolveColor('--bg-subtle'),
            popup: resolveColor('--bg-popup'),
            border: resolveColor('--border-default'),
            primary: resolveColor('--color-primary'),
            primaryWeak: resolveColor('--color-primary-weak'),
            actionBg: resolveColor('--bg-action'),
            actionInk: resolveColor('--text-on-action'),
            error: resolveColor('--color-error'),
            warning: resolveColor('--color-warning'),
            scrollSize: getComputedStyle(document.documentElement).getPropertyValue('--scrollbar-size').trim()
          };
          probe.remove();

          const swHost = document.querySelector('#sw');
          const swInput = swHost.shadowRoot.querySelector('input');
          const selPop = document.querySelector('#sel').shadowRoot.querySelector('.popover');
          const selOpt = selPop.querySelector('.opt[aria-selected="true"]');
          const multiRoot = document.querySelector('#multi').shadowRoot;
          const multiBtn = multiRoot.querySelector('button.primary');
          const multiErr = multiRoot.querySelector('.error');
          const hintBtn = document.querySelector('#hint').shadowRoot.querySelector('button.trigger');
          const numBox = document.querySelector('#num').shadowRoot.querySelector('.box');
          const numInput = document.querySelector('#num').shadowRoot.querySelector('input');
          const numLabel = document.querySelector('#num').shadowRoot.querySelector('gpc-field-label');
          const sliderRoot = document.querySelector('#slider').shadowRoot;
          const sliderPill = sliderRoot.querySelector('.unit-pill');
          const sliderLabel = sliderRoot.querySelector('gpc-field-label');
          const swHostCs = getComputedStyle(swHost);
          const swTrackBg = getComputedStyle(swInput).backgroundColor;
          const swKnobBg = getComputedStyle(swInput, '::after').backgroundColor;
          swInput.focus();
          const swTrackBgFocus = getComputedStyle(swInput).backgroundColor;
          swInput.blur();
          const numBgRest = getComputedStyle(numBox).backgroundColor;
          const numBorderRest = getComputedStyle(numBox).borderTopColor;
          numInput.focus();
          const numBgFocus = getComputedStyle(numBox).backgroundColor;
          const numBorderFocus = getComputedStyle(numBox).borderTopColor;
          numInput.blur();

          return {
            expected,
            swHostColor: swHostCs.color,
            swScrollSize: swHostCs.getPropertyValue('--pc-scroll-size').trim(),
            swTrackBg,
            swTrackBgFocus,
            swKnobBg,
            selPopBg: getComputedStyle(selPop).backgroundColor,
            selOptColor: getComputedStyle(selOpt).color,
            selOptBg: getComputedStyle(selOpt).backgroundColor,
            multiBtnBg: getComputedStyle(multiBtn).backgroundColor,
            multiBtnColor: getComputedStyle(multiBtn).color,
            multiErrColor: getComputedStyle(multiErr).color,
            hintWarnColor: getComputedStyle(hintBtn).color,
            numBgRest,
            numBorderRest,
            numBgFocus,
            numBorderFocus,
            numCaptionColor: getComputedStyle(numLabel).color,
            numRadius: getComputedStyle(numBox).borderRadius,
            sliderPillBg: getComputedStyle(sliderPill).backgroundColor,
            sliderCaptionColor: getComputedStyle(sliderLabel).color
          };
        },
        [themeId, appearance]
      );

      assert.equal(actual.swHostColor, actual.expected.body, `${themeId}: host ink`);
      assert.equal(actual.swScrollSize, actual.expected.scrollSize, `${themeId}: --pc-scroll-size`);
      assert.equal(actual.swTrackBg, actual.expected.actionBg, `${themeId}: gpc-switch track`);
      assert.equal(actual.swTrackBgFocus, actual.expected.actionBg, `${themeId}: gpc-switch checked track stays actionBg on focus`);
      assert.equal(actual.swKnobBg, actual.expected.actionInk, `${themeId}: gpc-switch knob`);
      await page.locator('#sw').locator('input').hover();
      const swTrackBgHover = await page.locator('#sw').locator('input').evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.equal(swTrackBgHover, actual.expected.actionBg, `${themeId}: gpc-switch checked track stays actionBg on hover`);
      await page.mouse.move(0, 0);
      assert.equal(actual.selPopBg, actual.expected.popup, `${themeId}: gpc-select popover bg`);
      assert.equal(actual.selOptColor, actual.expected.primary, `${themeId}: gpc-select selected accent`);
      assert.equal(actual.selOptBg, actual.expected.primaryWeak, `${themeId}: gpc-select selected tint`);
      assert.equal(actual.multiBtnBg, actual.expected.actionBg, `${themeId}: gpc-multiline primary bg`);
      assert.equal(actual.multiBtnColor, actual.expected.actionInk, `${themeId}: gpc-multiline primary ink`);
      assert.equal(actual.multiErrColor, actual.expected.error, `${themeId}: gpc-multiline error color`);
      assert.equal(actual.hintWarnColor, actual.expected.warning, `${themeId}: gpc-info-hint warn color`);
      assert.equal(actual.numBgRest, actual.expected.subtle, `${themeId}: gpc-number frameless subtle surface`);
      assert.equal(actual.numBorderRest, 'rgba(0, 0, 0, 0)', `${themeId}: gpc-number transparent rest border`);
      assert.equal(actual.numBgFocus, actual.expected.card, `${themeId}: gpc-number focused card surface`);
      assert.equal(actual.numBorderFocus, actual.expected.primary, `${themeId}: gpc-number focused accent border`);
      assert.equal(actual.numCaptionColor, actual.expected.muted, `${themeId}: gpc-number muted caption`);
      assert.equal(actual.numRadius, '6px', `${themeId}: default --pc-radius`);
      assert.equal(actual.sliderPillBg, actual.expected.subtle, `${themeId}: gpc-slider unit-pill subtle surface`);
      assert.equal(actual.sliderCaptionColor, actual.expected.muted, `${themeId}: gpc-slider muted caption`);
    }

    // Verify --radius-xs root token is actually bridged (not merely hitting the literal 6px fallback),
    // and explicit --gpc-* overrides on a host container still win over root tokens.
    const override = await page.evaluate(() => {
      document.documentElement.style.setProperty('--radius-xs', '7px');
      const numBox = document.querySelector('#num').shadowRoot.querySelector('.box');
      const ovSwHost = document.querySelector('#ov-sw');
      const ovSwInput = ovSwHost.shadowRoot.querySelector('input');
      const ovNumBox = document.querySelector('#ov-num').shadowRoot.querySelector('.box');
      return {
        bridgedRadiusXs: getComputedStyle(numBox).borderRadius,
        ovAccent: getComputedStyle(ovSwHost).getPropertyValue('--pc-accent').trim(),
        swTrackBg: getComputedStyle(ovSwInput).backgroundColor,
        swKnobBg: getComputedStyle(ovSwInput, '::after').backgroundColor,
        numRadius: getComputedStyle(ovNumBox).borderRadius
      };
    });
    assert.equal(override.bridgedRadiusXs, '7px');
    assert.equal(override.ovAccent, '#0055cc');
    assert.equal(override.swTrackBg, 'rgb(17, 68, 136)');
    assert.equal(override.swKnobBg, 'rgb(255, 255, 255)');
    assert.equal(override.numRadius, '8px');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
