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
const licenses = await Promise.all(
  ['lit', 'lit-html', 'lit-element', '@lit/reactive-element'].map(
    async (name) => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8'))
  )
);
await writeFile('dist/licenses.txt', licenses.join('\n'));
