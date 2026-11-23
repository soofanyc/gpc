import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

await build({
  entryPoints: { index: 'src/index.js', inspector: 'src/inspector/index.js' },
  outdir: 'dist',
  splitting: true,
  chunkNames: 'shared',
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  legalComments: 'inline'
});
// Inline the published CodeEditor stylesheet (including its imports) in the shadow root.
const skin = await build({ entryPoints: ['src/json-editor/editor.css'], bundle: true, minify: true, write: false });
await build({
  entryPoints: ['src/json-editor/index.js'], outfile: 'dist/json-editor.js', bundle: true,
  external: ['@glacier/content-view/code-editor'], format: 'esm', minify: true, target: 'es2022',
  plugins: [{ name: 'json-editor-skin', setup(builder) {
    builder.onLoad({ filter: /editor\.css$/ }, () => ({ contents: skin.outputFiles[0].text, loader: 'text' }));
  } }]
});
// A browser import map supplies this peer for the offline example. Application hosts supply their own.
const codeDemo = await build({
  entryPoints: ['@glacier/content-view/code-editor'], outfile: 'dist/code-editor-demo.js', bundle: true,
  format: 'esm', minify: true, target: 'es2022', legalComments: 'inline', metafile: true
});
// The ECharts runtime is shipped with the example only. Panel hosts import dist/index.js.
await build({
  entryPoints: ['examples/image-charts.js'],
  outfile: 'dist/image-chart-demo.js',
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  legalComments: 'inline'
});
const codePackages = new Set(Object.keys(codeDemo.metafile.inputs)
  .map(file => file.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1])
  .filter(name => name && name !== '@glacier/content-view'));
const licenses = await Promise.all(
  ['lit', 'lit-html', 'lit-element', '@lit/reactive-element', ...[...codePackages].sort()].map(
    async (name) => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8'))
  )
);
for (const file of ['echarts/LICENSE', 'echarts/NOTICE', 'zrender/LICENSE', 'tslib/LICENSE.txt']) {
  licenses.push(file + '\n' + await readFile('node_modules/' + file, 'utf8'));
}
await writeFile('dist/licenses.txt', licenses.join('\n'));
