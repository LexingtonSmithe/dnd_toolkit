// Optional local server: serves the site and offers the generator as a JSON API.
// The hosted site doesn't need it, because the generator runs in the browser.
import http from 'node:http';
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { generateMap } from '../public/maps/map.js';
import { toSvg } from '../public/maps/map-svg.js';
import { describeMap, ParamError, parseMap } from '../public/maps/params.js';
import { openapi } from './openapi.js';

const MAX_BODY = 32 * 1024;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
// Listed once at the start, so that no request path ever reaches the disk.
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const STATIC = Object.fromEntries(readdirSync(PUBLIC, { recursive: true })
  .map((file) => [file.replaceAll('\\', '/'), TYPES[file.split('.').at(-1)]])
  .filter(([, type]) => type)
  .map(([file, type]) => [`/${file}`.replace(/\/index\.html$/, '/'), [file, type]]));
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};

class HttpError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    Object.assign(this, { status, code, headers });
  }
}

async function readJson(req) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'unsupported_media_type', 'Send the body as application/json.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'too_large', 'The body is over 32 KB.', { Connection: 'close' });
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw new HttpError(400, 'invalid_json', 'The body is not valid JSON.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'invalid_json', 'The body must be a JSON object.');
  return body;
}

const allow = (req, ...methods) => {
  if (!methods.includes(req.method)) throw new HttpError(405, 'method_not_allowed', `Use ${methods.join(' or ')}.`, { Allow: methods.join(', ') });
};

/** An SVG is sent as it is. Everything else is sent as JSON. */
class Svg {
  constructor(text) { this.text = text; }
}

async function api(req, url) {
  const name = url.pathname.replace(/^\/api\/v1\/?/, '');
  const inputFor = async () => (req.method === 'POST' ? readJson(req) : Object.fromEntries(url.searchParams));
  if (name === 'maps' || name === 'maps/svg') {
    allow(req, 'GET', 'POST');
    const map = generateMap(parseMap(await inputFor()));
    return name === 'maps' ? map : new Svg(toSvg(map));
  }
  allow(req, 'GET');
  if (name === '') return { name: 'Map Maker API', endpoints: Object.keys(openapi.paths) };
  if (name === 'options') return { maps: describeMap() };
  if (name === 'openapi.json') return openapi;
  throw new HttpError(404, 'not_found', 'There is no such endpoint.');
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const json = (status, body, headers = {}) => {
      res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
      res.end(JSON.stringify(body, null, 2));
    };
    try {
      let url;
      try {
        url = new URL(req.url, 'http://localhost');
      } catch {
        throw new HttpError(400, 'bad_request', 'The address is not valid.');
      }
      if (url.pathname.startsWith('/api/')) {
        const result = await api(req, url);
        if (!(result instanceof Svg)) return json(200, result);
        res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES.svg, 'Cache-Control': 'no-store' });
        return res.end(result.text);
      }
      if (!Object.hasOwn(STATIC, url.pathname)) throw new HttpError(404, 'not_found', 'Page not found.');
      allow(req, 'GET');
      const [file, type] = STATIC[url.pathname];
      const body = await readFile(join(PUBLIC, file));
      res.writeHead(200, { ...HEADERS, 'Content-Type': type, 'Cache-Control': 'no-cache' });
      res.end(body);
    } catch (error) {
      if (error instanceof ParamError) return json(400, { error: { code: 'invalid_options', message: error.message, fields: error.fields } });
      if (error instanceof HttpError) return json(error.status, { error: { code: error.code, message: error.message } }, error.headers);
      console.error(error);
      json(500, { error: { code: 'internal', message: 'Something went wrong.' } });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4174);
  const host = process.env.HOST ?? '127.0.0.1';
  createServer().listen(port, host, () => console.log(`Rapid Map Maker: http://${host}:${port}`));
}
