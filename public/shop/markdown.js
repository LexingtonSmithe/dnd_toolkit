// The Markdown download.
import { factsOf, keeperLines, priceOf, summary, textOf, TEXTS, WINDOWS } from './sheet.js';

const lead = (label, text) => `**${label}:** ${text}`;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const table = (lines) => ['| Item | In stock | Price |', '| --- | --- | --- |', ...lines.map((line) => `| ${line.name} | ${line.count ?? '–'} | ${priceOf(line)} |`)].join('\n');
/** Rows of a table stay together, and every other line is a paragraph. */
const paragraphs = (text) => text.replace(/\n(?!\|)/g, '\n\n').replace(/([^|\n])\n\|/g, '$1\n\n|');

export function toMarkdown(shop, credits, notes) {
  return `${[
    `# ${shop.name}`,
    `${summary(shop)}. Prices: ${shop.prices.name.toLowerCase()}.`,
    shop.impression.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n'),
    `## Shopkeeper: ${shop.keeper.name}`, ...keeperLines(shop).map(([name, text]) => lead(name, text)),
    ...WINDOWS.flatMap(([title, keys]) => [`## ${title}`, ...keys.map((key) => lead(TEXTS[key], capital(shop[key])))]),
    '## Stock', table(shop.stock),
    ...(shop.treasure.length ? ['## Magic items', table(shop.treasure), ...shop.treasure.flatMap((line) => [`### ${line.name}`, factsOf(line).join(' '), paragraphs(textOf(line))])] : []),
    ...(notes ? ['## Notes', notes] : []),
    '---', ...credits,
  ].join('\n\n')}\n`;
}
