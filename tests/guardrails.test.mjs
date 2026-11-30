import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const srcDir = path.join(repoRoot, 'src');

function walkFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out.sort();
}

function collectRegisteredControlsByCategory() {
  const byCategory = new Map();
  for (const file of walkFiles(srcDir, ['.js'])) {
    const rel = path.relative(srcDir, file).split(path.sep).join('/');
    const category = rel.split('/')[0];
    const code = fs.readFileSync(file, 'utf8');
    for (const match of code.matchAll(/(?:register|customElements\.define)\(\s*['"](gpc-[a-z0-9-]+)['"]/g)) {
      if (!byCategory.has(category)) byCategory.set(category, new Set());
      byCategory.get(category).add(match[1]);
    }
  }
  return byCategory;
}

test('src/ 样式不含小于 11px 字号与 backdrop-filter blur 回归', () => {
  const smallFonts = [];
  const blurHits = [];

  for (const file of walkFiles(srcDir, ['.js', '.css'])) {
    const rel = path.relative(repoRoot, file).split(path.sep).join('/');
    const code = fs.readFileSync(file, 'utf8');

    for (const match of code.matchAll(/font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px/g)) {
      if (Number(match[1]) < 11) {
        const line = code.slice(0, match.index).split('\n').length;
        smallFonts.push(`${rel}:${line} (${match[0]})`);
      }
    }
    for (const match of code.matchAll(/(?<![a-z-])font\s*:\s*[^;]*?([0-9]+(?:\.[0-9]+)?)px/g)) {
      if (Number(match[1]) < 11) {
        const line = code.slice(0, match.index).split('\n').length;
        smallFonts.push(`${rel}:${line} (${match[0].trim()})`);
      }
    }
    for (const match of code.matchAll(/backdrop-filter\s*:\s*[^;]*blur\(/gi)) {
      const line = code.slice(0, match.index).split('\n').length;
      blurHits.push(`${rel}:${line} (${match[0]})`);
    }
  }

  assert.deepEqual(smallFonts, [], `src/ 存在小于 11px 的字号声明:\n${smallFonts.join('\n')}`);
  assert.deepEqual(blurHits, [], `src/ 禁止使用 backdrop-filter blur:\n${blurHits.join('\n')}`);
});

test('package.json exports 产物完整，且 src/ 注册的全部 gpc-* 控件均已接入构建入口', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    const resolved = path.join(repoRoot, target);
    assert.equal(fs.existsSync(resolved), true, `package.json exports["${subpath}"] -> ${target} 缺失`);
  }

  const readEntryWithChunks = (entryRel) => {
    const visited = new Set();
    const parts = [];
    const load = (relPath) => {
      if (visited.has(relPath)) return;
      visited.add(relPath);
      const abs = path.join(repoRoot, relPath);
      const code = fs.readFileSync(abs, 'utf8');
      parts.push(code);
      const dir = path.dirname(relPath);
      for (const match of code.matchAll(/(?:from|import)\s*['"](\.\/[^'"]+\.js)['"]/g)) {
        load(path.join(dir, match[1]));
      }
    };
    load(entryRel);
    return parts.join('\n');
  };

  const indexBundle = readEntryWithChunks('dist/index.js');
  const inspectorBundle = readEntryWithChunks('dist/inspector.js');
  const jsonEditorBundle = readEntryWithChunks('dist/json-editor.js');
  const byCategory = collectRegisteredControlsByCategory();

  for (const [category, tags] of byCategory.entries()) {
    const bundle = category === 'json-editor' ? jsonEditorBundle : indexBundle;
    const bundleName = category === 'json-editor' ? 'dist/json-editor.js' : 'dist/index.js';
    for (const tag of [...tags].sort()) {
      assert.equal(
        bundle.includes(`"${tag}"`) || bundle.includes(`'${tag}'`),
        true,
        `已注册控件 ${tag} 未包含在 ${bundleName} 及其 chunk 中，请检查 src/index.js 或对应子入口导出`
      );
      if (category === 'inspector') {
        assert.equal(
          inspectorBundle.includes(`"${tag}"`) || inspectorBundle.includes(`'${tag}'`),
          true,
          `已注册 inspector 控件 ${tag} 未包含在 dist/inspector.js 及其 chunk 中`
        );
      }
    }
  }
});

test('README.md 组件总数及 6 类目录表与 src/ 实际注册的 gpc-* 控件完全同步', () => {
  const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
  const byCategory = collectRegisteredControlsByCategory();
  const total = [...byCategory.values()].reduce((sum, set) => sum + set.size, 0);

  assert.match(readme, new RegExp(`共 \\*\\*${total} 个 \`gpc-\\*\` 自定义元素\\*\\*`), 'README 顶部总数与 src/ 实际注册数不一致');
  assert.match(readme, new RegExp(`一页查看全部 ${total} 个组件`), 'README GitHub Pages 描述总数与 src/ 不一致');
  assert.match(readme, new RegExp(`全部 ${total} 个组件一页集中展示`), 'README catalog 说明总数与 src/ 不一致');
  assert.match(readme, new RegExp(`## 组件目录（${total} 个 \`gpc-\\*\`）`), 'README 目录标题总数与 src/ 不一致');

  const categoryLabels = [
    ['inputs', '基础输入与选择'],
    ['inspector', '字段说明与操作'],
    ['composite', '组合配置'],
    ['color', '颜色与填充'],
    ['gallery', '图片与缩略图'],
    ['json-editor', '原生 JSON']
  ];

  for (const [category, label] of categoryLabels) {
    const expectedTags = [...(byCategory.get(category) || [])].sort();
    const rowPattern = new RegExp(`^\\|\\s*${label}\\s*\\|\\s*(\\d+)\\s*\\|\\s*([^|]+)\\|`, 'm');
    const match = readme.match(rowPattern);
    assert.ok(match, `README 组件目录缺少分类行：${label}`);

    const listedCount = Number(match[1]);
    assert.equal(listedCount, expectedTags.length, `README 分类「${label}」计数 (${listedCount}) 与 src/${category}/ 实际数 (${expectedTags.length}) 不一致`);

    const listedTags = [...match[2].matchAll(/`([a-z0-9-]+)`/g)]
      .map((item) => `gpc-${item[1]}`)
      .sort();
    assert.deepEqual(listedTags, expectedTags, `README 分类「${label}」列出的元素名与 src/${category}/ 实际注册标签不一致`);
  }
});
