// Everything saved in any of the tools. They share one address, so any page can read what they keep in the browser.
import { recall } from '../kit/kit.js';
import { TOOLS } from './tools.js';

const text = (value) => (typeof value === 'string' ? value : '');

async function linkTo(tool, { path = '', hash }, entry) {
  const page = `/${tool.id}/${path}`;
  if (!hash) return entry.query && typeof entry.query === 'object' ? `${page}?${new URLSearchParams(entry.query)}` : null;
  if (typeof entry[hash.field] !== 'string') return null;
  const module = await import(`/${tool.id}/${hash.module}`);
  return `${page}${await module[hash.call](entry[hash.field])}`;
}

async function savedIn(tool) {
  const entries = (tool.saved ?? []).flatMap((source) => {
    const list = recall(source.key);
    return Array.isArray(list) ? list.filter((entry) => entry && typeof entry === 'object').map((entry) => [source, entry]) : [];
  });
  const items = await Promise.all(entries.map(async ([source, entry]) => {
    const href = await linkTo(tool, source, entry).catch(() => null);
    return href && { tool, href, name: text(entry.name) || 'Untitled', summary: text(entry.summary) };
  }));
  return items.filter(Boolean);
}

/** Each thing as { tool, href, name, summary }. */
export const allSaved = async () => (await Promise.all(TOOLS.map(savedIn))).flat();
