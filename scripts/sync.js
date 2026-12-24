// Brings the whole suite into step, then tests every project:
//   1. stops if a project is missing commits from GitHub, as old copies would replace newer ones
//   2. stops if the copies of kit/ differ, as only a person can say which is right
//   3. copies the encounter, NPC and map makers into the one-shot maker, then every tool into the toolkit
//   4. runs every project's tests
//   npm run sync
// Nothing is committed, pulled or pushed.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TOOLS } from '../public/toolkit/tools.js';
import { findProject, KIT_FROM, readAll } from './update-tools.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const COPIES = ['update-encounters', 'update-npcs', 'update-maps']; // scripts in the one-shot maker
const OWN_KIT = ['rapid_map_maker']; // its kit has changes of its own

/** Runs a program and gives { ok, out }, without ever asking for a password. */
const run = (program, args, cwd) => new Promise((done) => {
  // Without this, tests started from inside a test run report to that one instead.
  const { NODE_TEST_CONTEXT: _context, ...env } = process.env;
  execFile(program, args, { cwd, env: { ...env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => done({ ok: !error, out: `${stdout}${stderr}`.trim() }));
});

/** The names of files that aren't the same in both folders, each as read by readAll. */
export const differences = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((name) => !a.has(name) || !b.get(name)?.equals(a.get(name))).sort();

/** What is missing from a project that GitHub has, on its own branch or the main one. */
export async function behind(folder) {
  const git = (...args) => run('git', args, folder);
  const fetched = await git('fetch', '--quiet', 'origin');
  const refs = [];
  for (const ref of ['@{upstream}', 'origin/main', 'origin/master']) if ((await git('rev-parse', '--verify', '--quiet', ref)).ok) refs.push(ref);
  const missing = [];
  for (const ref of refs) {
    const { ok, out } = await git('rev-list', '--count', `HEAD..${ref}`);
    if (ok && out !== '0') missing.push(`${out} behind ${ref === '@{upstream}' ? 'its branch on GitHub' : ref}`);
  }
  return { missing, isChecked: fetched.ok && refs.length > 0 };
}

const heading = (text) => console.log(`\n${text}`);

async function sync() {
  const projects = new Map(TOOLS.map(({ project }) => [project, findProject(project)]));
  const lost = [...projects].filter(([, folder]) => !folder).map(([name]) => name);
  if (lost.length) throw new Error(`Couldn’t find ${lost.join(', ')} beside this project.`);

  heading('Checking GitHub');
  const states = await Promise.all([...projects].map(async ([name, folder]) => [name, await behind(folder)]));
  for (const [name, { isChecked }] of states) if (!isChecked) console.log(`${name}: couldn’t reach GitHub, so it may be out of date.`);
  const old = states.filter(([, { missing }]) => missing.length);
  if (old.length) throw new Error(`Pull or merge these first, as nothing has been copied:\n${old.map(([name, { missing }]) => `  ${name}: ${missing.join(', ')}`).join('\n')}`);
  console.log('Nothing is known to be missing.');

  const kit = (name) => readAll(join(projects.get(name), 'public', 'kit'));
  const drifted = [...projects.keys()].filter((name) => name !== KIT_FROM && !OWN_KIT.includes(name) && existsSync(join(projects.get(name), 'public', 'kit')))
    .map((name) => [name, differences(kit(KIT_FROM), kit(name))]).filter(([, files]) => files.length);
  if (drifted.length) throw new Error(`public/kit/ should be the same as in ${KIT_FROM}. Copy the right version across first, as nothing has been copied:\n${drifted.map(([name, files]) => `  ${name}: ${files.join(', ')}`).join('\n')}`);

  heading('Copying');
  const steps = [...COPIES.map((name) => [name, projects.get(KIT_FROM)]), ['update-tools', ROOT]];
  for (const [name, folder] of steps) { // in order, as the toolkit copies what the one-shot maker has just been given
    const { ok, out } = await run(process.execPath, [join('scripts', `${name}.js`)], folder);
    console.log(`${name}: ${out.replaceAll('\n', '\n  ')}`);
    if (!ok) throw new Error(`${name} failed, so the rest was not copied or tested.`);
  }

  heading('Testing');
  const results = await Promise.all([['dnd_toolkit', ROOT], ...projects].map(async ([name, folder]) => [name, await run(process.execPath, ['--test', '--test-reporter=tap'], folder)]));
  for (const [name, { ok, out }] of results) {
    console.log(`${name}: ${ok ? `${/^# pass (\d+)/m.exec(out)?.[1] ?? 'all'} passed` : 'FAILED'}`);
    if (!ok) console.log(out);
  }
  const failed = results.filter(([, { ok }]) => !ok).map(([name]) => name);
  if (failed.length) throw new Error(`Tests failed in ${failed.join(', ')}.`);

  heading('Not committed');
  const changes = await Promise.all([['dnd_toolkit', ROOT], ...projects].map(async ([name, folder]) => [name, (await run('git', ['status', '--short'], folder)).out]));
  const waiting = changes.filter(([, out]) => out).map(([name, out]) => `${name}: ${out.split('\n').length} ${out.includes('\n') ? 'paths' : 'path'}`);
  console.log(waiting.join('\n') || 'Nothing.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await sync();
    console.log('\nThe suite is in step.');
  } catch (error) {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  }
}
