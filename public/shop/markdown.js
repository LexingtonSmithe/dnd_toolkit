// The Markdown download.
import { effectsOf, factsOf, keeperLines, priceOf, summary, textOf, TEXTS, WINDOWS } from './sheet.js';

const lead = (label, text) => `**${label}:** ${text}`;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const cell = (text) => text.replace(/[\\|]/g, '\\$&');
/** What the DM wrote about something of their own goes beside its name, as it isn't rules. */
const called = (line) => cell(line.own !== undefined && line.text ? `${line.name}: ${line.text}` : line.name);
const table = (lines) => ['| Item | In stock | Price |', '| --- | --- | --- |', ...lines.map((line) => `| ${called(line)} | ${line.count ?? '–'} | ${cell(priceOf(line))} |`)].join('\n');
/** Rows of a table stay together, and every other line is a paragraph. */
const paragraphs = (text) => text.replace(/\n(?!\|)/g, '\n\n').replace(/([^|\n])\n\|/g, '$1\n\n|');

export function toMarkdown(shop, credits, notes) {
  return `${[
    `# ${shop.name}`,
    `${summary(shop)}. Prices: ${shop.prices.name.toLowerCase()}.`,
    shop.impression.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n'),
    `## Shopkeeper: ${shop.keeper.name}`, ...keeperLines(shop).map(([name, text]) => lead(name, text)),
    ...WINDOWS.flatMap(([title, keys]) => [`## ${title}`, ...keys.map((key) => lead(TEXTS[key], capital(shop[key])))]),
    ...(shop.menu ? ['## Menu', ...shop.menu.flatMap(({ name, lines }) => [`### ${name}`, lines.map((line) => `- **${line.name}**, ${priceOf(line)}. ${line.text ?? ''}`.trim()).join('\n')])] : []),
    ...(effectsOf(shop).length ? ['## What the menu does', ...effectsOf(shop).map(({ name, effect }) => lead(name, effect))] : []),
    shop.menu ? '## Also for sale' : '## Stock', table(shop.stock),
    ...(shop.treasure.length ? ['## Magic items', table(shop.treasure), ...shop.treasure.filter(({ item }) => item).flatMap((line) => [`### ${line.name}`, factsOf(line).join(' '), paragraphs(textOf(line))])] : []),
    ...(notes ? ['## Notes', notes] : []),
    '---', ...credits,
  ].join('\n\n')}\n`;
}
