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
const licenses = await Promise.all(
  ['lit', 'lit-html', 'lit-element', '@lit/reactive-element'].map(
    async (name) => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8'))
  )
);
for (const file of ['echarts/LICENSE', 'echarts/NOTICE', 'zrender/LICENSE', 'tslib/LICENSE.txt']) {
  licenses.push(file + '\n' + await readFile('node_modules/' + file, 'utf8'));
}
await writeFile('dist/licenses.txt', licenses.join('\n'));
