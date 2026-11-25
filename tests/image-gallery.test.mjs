import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

let browser, server, url;
before(async () => {
  server = await serve(0);
  url = 'http://127.0.0.1:' + server.address().port + '/examples/image-gallery.html';
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(async () => {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('替换背景按当前格式打开，取消放弃候选，应用后保留背景布局', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  try {
    assert.equal((await page.goto(url)).status(), 200);
    const open = page.getByRole('button', { name: '更换背景图片' });
    const dialog = page.getByRole('dialog', { name: '选择图片资源' });
    const filter = dialog.getByLabel('文件格式');
    const photo = dialog.getByRole('button', { name: '港区夜景' });
    const background = page.locator('#wallpaper');
    const layer = () =>
      background.evaluate((el) => [
        el.style.backgroundImage,
        el.style.backgroundSize,
        el.style.backgroundPosition,
        el.style.backgroundRepeat
      ]);
    const before = await layer();
    await open.click();
    assert.equal(await filter.inputValue(), 'svg');
    assert.equal(await dialog.locator('.tile').count(), 5);
    const search = dialog.getByRole('searchbox', { name: '搜索图片' });
    const cup = dialog.getByRole('button', { name: '陶杯插画', exact: true });
    await cup.click();
    await search.fill('点阵');
    assert.equal(await dialog.locator('.tile').count(), 1);
    assert.ok(await dialog.getByRole('button', {name:'应用', exact:true}).isDisabled());
    await search.press('Tab');
    assert.ok(await dialog.getByRole('button', { name: '清空关键词' }).evaluate(el => el.matches(':focus')));
    await page.keyboard.press('Escape');
    assert.equal(await dialog.locator('.tile').count(), 5);
    assert.equal(await filter.inputValue(), 'svg');
    assert.equal(await cup.getAttribute('aria-pressed'), 'true');
    assert.ok(await search.evaluate(el => el.matches(':focus')));
    await filter.selectOption('');
    await photo.click();
    await dialog.getByRole('button', { name: '取消' }).click();
    assert.deepEqual(await layer(), before);
    await open.click();
    assert.equal(await filter.inputValue(), 'svg');
    await filter.selectOption('webp');
    await photo.click();
    await dialog.getByRole('button', { name: '应用' }).click();
    assert.match((await layer())[0], /port-coldchain.webp/);
    assert.deepEqual((await layer()).slice(1), before.slice(1));
    await open.click();
    assert.equal(await filter.inputValue(), 'webp');
    assert.equal(await photo.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    assert.ok(await open.evaluate((el) => el.matches(':focus')));
    await page.getByRole('button', { name: '移除背景图片' }).click();
    await page.getByRole('button', { name: '选择背景图片' }).click();
    assert.equal(await filter.inputValue(), '');
    assert.equal(await dialog.locator('.tile').count(), 6);
  } finally {
    await page.close();
  }
});

test('背景缩放、定位和平铺可独立设置，点选十二种画法立即换图，刷新可恢复', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(3500);
  try {
    await page.goto(url);
    const layer = (field) => page.locator('#wallpaper').evaluate((el, key) => el.style[key], field);
    const scale = page.getByLabel('缩放', { exact: true });
    assert.ok(await page.getByRole('radio', {name:'不重复', exact:true}).isChecked());
    assert.equal(await layer('backgroundRepeat'), 'no-repeat');
    await page.getByRole('radio', {name:'横向', exact:true}).check();
    for (const mode of ['cover', 'contain', 'auto']) {
      await scale.selectOption(mode);
      assert.equal(await layer('backgroundSize'), mode);
      assert.equal(await page.getByRole('radio', {name:'横向', exact:true}).isVisible(), mode !== 'cover');
      assert.equal(await layer('backgroundRepeat'), 'repeat-x');
    }
    await scale.selectOption('custom');
    const widthUnit = page.getByRole('combobox', {name:'图片宽度单位'});
    const heightUnit = page.getByRole('combobox', {name:'图片高度单位'});
    assert.equal(await widthUnit.inputValue(), 'auto');
    assert.equal(await heightUnit.inputValue(), 'auto');
    await heightUnit.selectOption('%');
    await page.getByRole('textbox', {name:'图片高度'}).press('Escape');
    assert.equal(await heightUnit.inputValue(), 'auto');
    await widthUnit.selectOption('px');
    const width = page.getByRole('textbox', { name: '图片宽度' });
    assert.equal(await layer('backgroundSize'), 'auto');
    await width.fill('96');
    assert.equal(await layer('backgroundSize'), '96px auto');
    await width.press('Enter');
    assert.equal(await layer('backgroundSize'), '96px auto');
    await width.fill('120p');
    await width.press('Enter');
    assert.equal(await width.inputValue(), '120p');
    assert.equal(await width.getAttribute('aria-invalid'), 'true');
    await page.getByRole('alert').filter({ hasText: '宽高可以用像素、百分比或 auto' }).waitFor();
    assert.equal(await layer('backgroundSize'), '96px auto');
    await width.press('Escape');
    assert.equal(await width.inputValue(), '96');
    assert.equal(await width.getAttribute('aria-invalid'), 'false');
    await heightUnit.selectOption('%');
    const height = page.getByRole('textbox', {name:'图片高度'});
    await height.fill('37.5');
    await height.press('Enter');
    assert.equal(await layer('backgroundSize'), '96px 37.5%');
    await widthUnit.selectOption('auto');
    assert.equal(await layer('backgroundSize'), 'auto 37.5%');
    await heightUnit.selectOption('auto');
    assert.equal(await scale.inputValue(), 'custom');
    await widthUnit.selectOption('px');
    await width.fill('96px');
    await width.press('Enter');
    await widthUnit.selectOption('%');
    assert.equal(await layer('backgroundSize'), '96% auto');
    await widthUnit.selectOption('px');
    await page.getByRole('button', { name: '右下', exact: true }).click();
    const x = page.getByRole('spinbutton', { name: '位置 X' });
    await x.fill('12');
    assert.equal(await layer('backgroundPosition'), '12% 100%');
    await x.press('Escape');
    assert.equal(await layer('backgroundPosition'), '100% 100%');
    await x.fill('23.5');
    await x.press('Enter');
    assert.equal(await layer('backgroundPosition'), '23.5% 100%');
    for (const [label, css] of [
      ['不重复', 'no-repeat'],
      ['纵向', 'repeat-y'],
      ['双向', 'repeat'],
      ['横向', 'repeat-x']
    ]) {
      await page.getByRole('radio', { name: label }).check();
      assert.equal(await layer('backgroundRepeat'), css);
    }
    const open = page.getByRole('button', { name: '切换图表类型' });
    const dialog = page.getByRole('dialog', { name: '选择图表画法' });
    await open.click();
    const names = await dialog
      .locator('.tile')
      .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('aria-label')));
    assert.equal(names.length, 12);
    assert.equal(await dialog.getByRole('combobox').count(), 0);
    assert.equal(await dialog.getByRole('button', { name: '应用' }).count(), 0);
    await dialog.locator('.tile').last().locator('svg').waitFor({ state: 'attached' });
    assert.equal(await dialog.locator('.tile svg').count(), 12);
    await page.keyboard.press('End');
    assert.equal(await dialog.locator('.tile:focus').getAttribute('aria-label'), names.at(-1));
    for (const [index, name] of names.entries()) {
      if (index) await open.click();
      await dialog.getByRole('button', { name, exact: true }).click();
      assert.equal(await dialog.count(), 0);
      assert.ok(await page.getByRole('button', { name: '切换图表类型，当前为' + name, exact: true }).isVisible());
      assert.equal(await page.locator('#chart').getAttribute('aria-label'), '月度渠道订单，' + name);
      assert.ok((await page.locator('#chart svg path').count()) > 0);
    }
    await page.reload();
    assert.equal(await page.locator('#chart').getAttribute('drawing'), 'stacked-percent-bar');
    assert.equal(await layer('backgroundSize'), '96px auto');
    assert.equal(await layer('backgroundPosition'), '23.5% 100%');
    assert.equal(await layer('backgroundRepeat'), 'repeat-x');
    assert.match(await layer('backgroundImage'), /coast.svg/);
    await scale.selectOption('cover');
    await scale.selectOption('custom');
    assert.equal(await widthUnit.inputValue(), 'auto');
    assert.equal(await heightUnit.inputValue(), 'auto');
    assert.equal(await layer('backgroundSize'), 'auto');
    assert.equal(await layer('backgroundRepeat'), 'repeat-x');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally {
    await page.close();
  }
});

test('上传的图片应用后才进入资源库，PNG 和 JPEG 按当前文件重新筛选', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  try {
    await page.goto(url);
    const open = page.getByRole('button', { name: '更换背景图片' });
    const dialog = page.getByRole('dialog');
    const filter = dialog.getByLabel('文件格式');
    const input = dialog.locator('input[type=file]');
    const upload = async (name, mime) => {
      const bytes = await page.evaluate(
        (mime) => document.createElement('canvas').toDataURL(mime).split(',')[1],
        mime
      );
      await input.setInputFiles({ name, mimeType: mime, buffer: Buffer.from(bytes, 'base64') });
      await dialog.getByRole('button', { name, exact: true }).waitFor();
    };
    await open.click();
    await input.setInputFiles({
      name: 'broken.png',
      mimeType: 'image/png',
      buffer: Buffer.from('not a picture')
    });
    await dialog.getByRole('alert').filter({ hasText: '无法解码' }).waitFor();
    await upload('灯光.PNG', 'image/png');
    await dialog.getByRole('button', { name: '取消' }).click();
    await open.click();
    await filter.selectOption('png');
    assert.equal(await dialog.locator('.tile').count(), 0);
    assert.ok(await dialog.getByRole('button', { name: '应用' }).isDisabled());
    for (const [name, mime, ext] of [
      ['灯光.PNG', 'image/png', 'png'],
      ['港口.JPG', 'image/jpeg', 'jpeg'],
      ['岸线.jpeg', 'image/jpeg', 'jpeg']
    ]) {
      await upload(name, mime);
      await dialog.getByRole('button', { name: '应用' }).click();
      await open.click();
      assert.equal(await filter.inputValue(), ext);
      assert.equal(
        await dialog.getByRole('button', { name, exact: true }).getAttribute('aria-pressed'),
        'true'
      );
    }
    assert.equal(await dialog.locator('.tile').count(), 2);
    await dialog.getByLabel('搜索图片').fill('岸线');
    assert.equal(await dialog.locator('.tile').count(), 1);
  } finally {
    await page.close();
  }
});
