import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BackupError, mergeBackup, readBackup, writeBackup } from '../public/toolkit/backup.js';
import { TOOLS } from '../public/toolkit/tools.js';
import { adapt, adaptPage, checkTools, modulesOf } from '../scripts/update-tools.js';
import { behind, differences } from '../scripts/sync.js';
import { createServer } from '../src/server.js';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const files = readdirSync(PUBLIC, { recursive: true }).map((file) => file.replaceAll('\\', '/'));
const read = (file) => readFileSync(join(PUBLIC, file), 'utf8');
const page = (body = '') => `<html><head></head><body class="x">${body}</body></html>`;

const server = createServer();
let site;
before(() => new Promise((done) => { server.listen(0, '127.0.0.1', () => { site = `http://127.0.0.1:${server.address().port}`; done(); }); }));
after(() => server.close());

test('every tool has a page, an icon and the bar, with itself marked', () => {
  for (const { id } of TOOLS) {
    assert.ok(existsSync(join(PUBLIC, id, 'favicon.svg')), `${id} has no favicon.svg`);
    const html = read(`${id}/index.html`);
    for (const other of TOOLS) assert.ok(html.includes(`<a href="/${other.id}/"${other.id === id ? ' aria-current="page"' : ''}>${other.name}</a>`), `${id} has no link to ${other.id}`);
  }
});

test('every link, stylesheet, script, font and import leads to a file', () => {
  const missing = [];
  const check = (from, to) => {
    if (/^(#|\?|data:|https?:|mailto:|node:)/.test(to)) return;
    const path = to.replace(/[?#].*$/, '');
    const target = path.startsWith('/') ? path.slice(1) : posix.join(dirname(from), path);
    const file = target === '' || target.endsWith('/') ? `${target}index.html` : target;
    if (!files.includes(file)) missing.push(`${from} -> ${to}`);
  };
  for (const file of files.filter((name) => name !== 'toolkit/tools.js')) { // which only talks about code
    const patterns = file.endsWith('.html') ? [/\b(?:href|src)="([^"]+)"/g]
      : file.endsWith('.css') ? [/url\("?([^")]+)"?\)/g]
        : file.endsWith('.js') ? [/^\s*(?:import|export)\b[^'"`;]*?from\s*'([^']+)'/gm, /^\s*import\s*'([^']+)'/gm, /location\.replace\(`([^`$]+)/g] : [];
    for (const pattern of patterns) for (const [, to] of read(file).matchAll(pattern)) check(file, to);
  }
  assert.deepEqual(missing, []);
});

test('what tools save has a name of its own, and its link maker exists', async () => {
  const keys = TOOLS.flatMap(({ saved = [] }) => saved.map(({ key }) => key));
  assert.equal(new Set(keys).size, keys.length);
  for (const { id, saved = [] } of TOOLS) {
    const code = files.filter((file) => file.startsWith(`${id}/`) && file.endsWith('.js')).map(read).join('\n');
    for (const { key, path = '', hash } of saved) {
      assert.ok(code.includes(`'${key}'`), `${id} doesn’t use ${key}`);
      assert.ok(files.includes(`${id}/${path}index.html`));
      if (hash) assert.equal(typeof (await import(`../public/${id}/${hash.module}`))[hash.call], 'function');
    }
  }
});

test('a page is moved to its own folder, and links to other sites are left alone', () => {
  const html = adaptPage(page('<a href="/">a</a><img src="/x.svg"><a href="//cdn.test/y">b</a><a href="https://a.test/">c</a><a href="z">d</a>'), 'new', [{ id: 'new', name: 'A & B' }]);
  for (const part of ['href="/new/">a', 'src="/new/x.svg"', 'href="//cdn.test/y"', 'href="https://a.test/"', 'href="z"', 'aria-current="page">A &amp; B<']) assert.ok(html.includes(part), part);
});

test('a listed change that no longer fits stops the update', () => {
  const tool = { id: 'new', name: 'New', replace: [['a.js', 'old', 'new']] };
  const from = (code) => new Map([['index.html', Buffer.from(page())], ['_headers', Buffer.from('')], ['a.js', Buffer.from(code)]]);
  const adapted = adapt(from('is old'), tool, [tool]);
  assert.equal(adapted.get('a.js').toString(), 'is new');
  assert.ok(!adapted.has('_headers'));
  assert.throws(() => adapt(from('gone'), tool, [tool]), /found it 0 times/);
  assert.throws(() => adapt(from('old old'), tool, [tool]), /found it 2 times/);
});

test('every page waits until it can be drawn, with the one font they share', () => {
  assert.deepEqual(files.filter((file) => file.endsWith('.woff2')), ['kit/fonts/handjet.woff2']);
  for (const file of files.filter((name) => name.endsWith('.html'))) {
    assert.match(read(file), /<link rel="preload" href="\/kit\/fonts\/handjet\.woff2" as="font" type="font\/woff2" crossorigin>/, file);
    assert.match(read(file), /<script type="module" blocking="render" /, file);
  }
});

test('a page lists every module it needs, once', () => {
  const code = new Map([['app.js', "import { a } from './a/one.js';\nimport './two.js';"], ['a/one.js', "export { b } from '../two.js';\nimport c from './three.js';"], ['two.js', "import './app.js';"], ['a/three.js', '']]);
  assert.deepEqual(modulesOf(code, 'app.js').sort(), ['a/one.js', 'a/three.js', 'two.js']);
  for (const { id } of TOOLS) assert.ok(read(`${id}/index.html`).match(/rel="modulepreload"/g).length > 3, id);
});

test('ids have to be safe and different', () => {
  for (const ids of [['../x'], ['kit'], ['toolkit'], ['A'], ['a', 'a']]) assert.throws(() => checkTools(ids.map((id) => ({ id }))));
  checkTools(TOOLS);
});

test('the server has every page, adds a missing slash, and has nothing else', async () => {
  for (const path of ['/', ...TOOLS.map(({ id }) => `/${id}/`)]) {
    const res = await fetch(site + path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  }
  assert.match((await fetch(`${site}/kit/fonts/handjet.woff2`)).headers.get('cache-control'), /immutable/);
  assert.equal((await fetch(`${site}/npc/`)).headers.get('cache-control'), 'no-cache');
  const moved = await fetch(`${site}/npc?seed=a`, { redirect: 'manual' });
  assert.deepEqual([moved.status, moved.headers.get('location')], [307, '/npc/?seed=a']);
  for (const path of ['/nope', '/_headers', '/..%2fpackage.json', '//example.com']) assert.equal((await fetch(site + path, { redirect: 'manual' })).status, 404, path);
  assert.equal((await fetch(site, { method: 'POST' })).status, 405);
});

test('files that were added, removed or changed are all differences', () => {
  const folder = (entries) => new Map(Object.entries(entries).map(([name, text]) => [name, Buffer.from(text)]));
  assert.deepEqual(differences(folder({ same: 'a', changed: 'a', removed: '' }), folder({ same: 'a', changed: 'b', added: '' })), ['added', 'changed', 'removed']);
  assert.deepEqual(differences(folder({ same: 'a' }), folder({ same: 'a' })), []);
});

test('a project that is missing commits is noticed, on its own branch and behind the main one', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'toolkit-'));
  try {
    const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, stdio: 'pipe' });
    const [hub, mine, theirs] = ['hub', 'mine', 'theirs'].map((name) => join(folder, name));
    git(folder, 'init', '--bare', '-b', 'main', hub);
    git(folder, 'clone', hub, theirs);
    git(theirs, 'checkout', '-B', 'main');
    git(theirs, 'commit', '--allow-empty', '-m', 'one');
    git(theirs, 'push', 'origin', 'main');
    git(folder, 'clone', hub, mine);
    assert.deepEqual(await behind(mine), { missing: [], isChecked: true });
    git(theirs, 'commit', '--allow-empty', '-m', 'two');
    git(theirs, 'push', 'origin', 'main');
    assert.deepEqual((await behind(mine)).missing, ['1 behind its branch on GitHub', '1 behind origin/main']);
    git(mine, 'checkout', '-b', 'feature');
    assert.deepEqual((await behind(mine)).missing, ['1 behind origin/main']);
    git(mine, 'merge', 'origin/main');
    git(mine, 'commit', '--allow-empty', '-m', 'three');
    assert.deepEqual((await behind(mine)).missing, []); // being ahead is fine
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
  }
});

// ---------- Backups ----------

const SETTINGS = ['print-borders', 'print-borders-character', 'toolbox-new-size', 'toolbox-screen']; // not in a backup
const reader = (kept) => (key) => structuredClone(kept[key] ?? null);
const map = (title) => JSON.stringify({ format: 'rapid-map', title });
const full = () => ({
  'saved-npcs': [{ name: 'Nim', summary: 'Halfling', query: { seed: 'a1', age: 40 } }],
  'saved-characters': [{ name: 'Bul', summary: 'Dwarf', query: { seed: 'b1' } }],
  'saved-maps': [{ name: 'Town', summary: '', query: { file: 'f1' } }],
  'toolbox-saved': [{ id: 'm1', name: 'Cave', summary: '', map: map('Cave') }],
  'toolbox-map': { map: map('Not saved'), savedAs: null },
  'opened-maps': [['f1', 'text']],
  'npc-notes': { a1: 'Owes money' },
  theme: 'dark',
});
let made = 0;
const merge = (from, here) => mergeBackup(TOOLS, readBackup(writeBackup(TOOLS, reader(from)).text), reader(here), () => `new${made++}`);

test('everything a tool stores is either in a backup or known to be a setting', () => {
  const known = [...SETTINGS, ...TOOLS.flatMap(({ saved = [], keeps = [] }) => [...saved, ...keeps].map(({ key }) => key))];
  const code = files.filter((file) => file.endsWith('.js') && TOOLS.some(({ id }) => file.startsWith(`${id}/`)));
  const used = new Set(code.flatMap((file) => [...read(file).matchAll(/_KEY = '([^']+)'|createSaved\('([^']+)'\)|\b(?:store|recall|setItem|getItem)\('([^']+)'/g)].map(([, a, b, c]) => a ?? b ?? c)));
  used.delete('theme');
  assert.ok(used.size > 8);
  assert.deepEqual([...used].filter((key) => !known.includes(key)), []);
});

test('a backup puts everything back in an empty browser, and only once', () => {
  const { theme: _theme, ...wanted } = full();
  assert.equal(writeBackup(TOOLS, reader(full())).count, 6); // the opened file belongs to the saved map
  const { changes, ...counts } = merge(full(), {});
  assert.deepEqual(changes, wanted);
  assert.deepEqual(counts, { added: 6, same: 0, damaged: 0 });
  const again = merge(full(), changes);
  assert.deepEqual([again.changes, again.added, again.same], [{}, 0, 6]);
});

test('restoring never replaces what is here, and repeating it changes nothing', () => {
  const here = {
    'saved-npcs': [{ name: 'Maro', summary: '', query: { seed: 'z9' } }],
    'toolbox-saved': [{ id: 'm1', name: 'Cave', summary: '', map: map('Cave, changed') }],
    'toolbox-map': { map: map('Being drawn'), savedAs: null },
    'npc-notes': { a1: 'Is a spy', z9: 'Friendly' },
  };
  const { changes } = merge(full(), here);
  assert.deepEqual(changes['saved-npcs'].map(({ name }) => name), ['Maro', 'Nim']);
  assert.deepEqual(changes['toolbox-saved'].map(({ name }) => name), ['Cave', 'Cave (from backup)', 'Not saved']);
  assert.equal(new Set(changes['toolbox-saved'].map(({ id }) => id)).size, 3);
  assert.deepEqual(changes['toolbox-saved'][0], here['toolbox-saved'][0]);
  assert.ok(!('toolbox-map' in changes));
  assert.equal(changes['npc-notes'].z9, 'Friendly');
  assert.match(changes['npc-notes'].a1, /^Is a spy[^]*Owes money$/);
  assert.deepEqual(merge(full(), { ...here, ...changes }).changes, {});
});

test('damaged and unknown things in a backup are left out', () => {
  const kept = JSON.parse(`{ "theme": "dark", "other": [1], "__proto__": { "x": 1 }, "saved-npcs": [null, 5, { "name": "No query" }, { "name": "Deep", "query": { "a": { "b": 1 } } }, { "name": "Good", "query": { "seed": "a" } }],
    "saved-characters": "text", "toolbox-saved": [{ "id": "../x", "name": "Bad id", "map": "" }], "toolbox-map": { "map": "not json" }, "npc-notes": { "a": 5, "__proto__": "odd" }, "opened-maps": [["f"]] }`);
  const { changes, added, damaged } = mergeBackup(TOOLS, kept, () => null, () => 'n');
  assert.deepEqual(Object.keys(changes).sort(), ['npc-notes', 'saved-npcs']);
  assert.deepEqual(changes['saved-npcs'].map(({ name }) => name), ['Good']);
  assert.equal(Object.getPrototypeOf(changes['npc-notes']), Object.prototype);
  assert.deepEqual([added, damaged], [2, 9]);
});

test('other files are refused', () => {
  for (const text of ['', 'null', '[]', '{}', '{"format":"rapid-map"}', '{"format":"dnd-toolkit-backup","version":1}', '{"format":"dnd-toolkit-backup","version":"1","kept":{}}']) assert.throws(() => readBackup(text), BackupError, text);
  assert.throws(() => readBackup('{"format":"dnd-toolkit-backup","version":2,"kept":{}}'), /newer/);
});
