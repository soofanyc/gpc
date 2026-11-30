import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const outFile = path.join(root, 'dist/gpc-controls-catalog-offline.html');

const assetDefs = [
  ['coast', '海岸等高线', 'coast.svg', 'image/svg+xml', 208, 144, '110px auto'],
  ['port', '港区夜景', 'port-coldchain.webp', 'image/webp', 720, 408],
  ['cup', '陶杯插画', 'cup-original.svg', 'image/svg+xml', 800, 600],
  ['dots', '点阵底图', 'dots.svg', 'image/svg+xml', 24, 24, '22px 22px'],
  ['linen', '斜纹底图', 'linen.svg', 'image/svg+xml', 24, 24, '21px 21px'],
  ['grid', '工程方格', 'blueprint.svg', 'image/svg+xml', 48, 48, '34px 34px']
];

const inlinedAssets = await Promise.all(
  assetDefs.map(async ([id, label, file, mime, width, height, tileSize]) => {
    const buf = await readFile(path.join(root, 'examples', file));
    return {
      id,
      label,
      path: file,
      src: `data:${mime};base64,${buf.toString('base64')}`,
      width,
      height,
      tileSize
    };
  })
);

const inlineAssetsModule = `
export const assets = ${JSON.stringify(inlinedAssets)};
export function picture(item) {
  const thumb = document.createElement('span');
  thumb.style.backgroundColor = item.id === 'cup' ? '#e8e4d8' : '#18383c';
  thumb.style.backgroundImage = 'url("' + item.src + '")';
  thumb.style.backgroundPosition = 'center';
  thumb.style.backgroundSize = item.tileSize ?? (item.id === 'cup' ? 'contain' : 'cover');
  thumb.style.backgroundRepeat = item.tileSize ? 'repeat' : 'no-repeat';
  return thumb;
}
`;

const jsResult = await build({
  entryPoints: [path.join(root, 'examples/catalog.js')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  plugins: [
    {
      name: 'offline-inline-overrides',
      setup(b) {
        b.onResolve({ filter: /^\.\/image-assets\.js$/ }, () => ({
          path: 'offline-image-assets',
          namespace: 'offline'
        }));
        b.onLoad({ filter: /.*/, namespace: 'offline' }, () => ({
          contents: inlineAssetsModule,
          loader: 'js'
        }));
        b.onResolve({ filter: /^@glacier\/content-view\/code-editor$/ }, () => ({
          path: path.join(root, 'dist/code-editor-demo.js')
        }));
      }
    }
  ]
});

const cssText = await readFile(path.join(root, 'examples/catalog.css'), 'utf8');
const htmlTemplate = await readFile(path.join(root, 'examples/catalog.html'), 'utf8');
const safeJs = jsResult.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const offlineHtml = htmlTemplate
  .replace(/<link rel="stylesheet" href="\/examples\/catalog\.css" \/>/, () => `<style>\n${cssText}\n</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>\s*/m, '')
  .replace(
    /<script type="module" src="\/examples\/catalog\.js"><\/script>/,
    () => `<script>\n${safeJs}\n</script>`
  );

await writeFile(outFile, offlineHtml, 'utf8');
console.log(`Generated ${outFile} (${(Buffer.byteLength(offlineHtml) / 1024).toFixed(1)} KB)`);
