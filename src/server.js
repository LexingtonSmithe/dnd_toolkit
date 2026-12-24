// Serves public/ on this computer, as Cloudflare does for the hosted site.
import http from 'node:http';
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
// The same headers as the hosted site, so that anything they block is noticed here first.
const RULES = (await readFile(join(PUBLIC, '_headers'), 'utf8')).trim().split(/\r?\n(?=\S)/).map((rule) => {
  const [path, ...lines] = rule.split(/\r?\n/).map((line) => line.trim());
  return { start: path.replace(/\*$/, ''), headers: Object.fromEntries(lines.map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()])) };
});
const headersFor = (path) => Object.assign({}, ...RULES.filter(({ start }) => path.startsWith(start)).map(({ headers }) => headers));

// Listed once at the start, so that no request path ever reaches the disk.
const STATIC = new Map(readdirSync(PUBLIC, { recursive: true }).map((file) => file.replaceAll('\\', '/'))
  .filter((file) => TYPES[file.split('.').at(-1)]).map((file) => [`/${file.replace(/(^|\/)index\.html$/, '$1')}`, file]));

export function createServer() {
  return http.createServer(async (req, res) => {
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { 'Content-Type': TYPES.txt, 'Cache-Control': 'no-cache', ...headersFor(req.url), ...headers });
      res.end(body);
    };
    try {
      if (!['GET', 'HEAD'].includes(req.method)) return send(405, 'Use GET.', { Allow: 'GET, HEAD' });
      const [path, ...query] = req.url.split('?');
      const file = STATIC.get(path);
      if (file) return send(200, await readFile(join(PUBLIC, file)), { 'Content-Type': TYPES[file.split('.').at(-1)] });
      if (STATIC.has(`${path}/`)) return send(307, '', { Location: [`${path}/`, ...query].join('?') });
      return send(404, 'Page not found.');
    } catch (error) {
      console.error(error);
      return send(500, 'Something went wrong.');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4178);
  const host = process.env.HOST ?? '127.0.0.1';
  createServer().listen(port, host, () => console.log(`The DnD Toolkit: http://${host}:${port}`));
}
