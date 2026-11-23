import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

/** Serve the installed examples and browser module on loopback. Port 0 selects a free port for tests. */
export async function serve(port = 43230) {
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = pathname === '/' ? 'examples/index.html' : pathname.slice(1);
    if (!/^(examples|dist)\/[\w.-]+$/.test(file)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = await readFile(path.join(root, file));
      res
        .writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
        .end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve(Number(process.env.PORT || 43230));
  console.log('配置控件实例 http://127.0.0.1:' + server.address().port + '/');
}
