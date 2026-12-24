// What a stat block shows, for the page and the Markdown download. Each fact appears once.
const NAMES = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
export const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);

export const abilities = (block) => NAMES.map((name, i) => ({ name, short: name.slice(0, 3), score: block.scores[i], bonus: Math.floor((block.scores[i] - 10) / 2) }));

// What the armour is made of only matters if there is a second number, such as with a shield.
const armour = ({ ac, armour: text }) => (/, \d/.test(text) ? text.replace(' (natural armour)', '') : String(ac));
export const vitals = (block) => [['AC', armour(block)], ['HP', `${block.hp} (${block.dice})`]];

const list = (parts) => parts.join(parts.some((part) => part.includes(',')) ? '; ' : ', ');
const split = (text, by) => text?.split(by) ?? [];
function immunities({ immune, unaffected }) {
  const damage = split(immune, '; ');
  // Whatever is immune to poison can't be poisoned either.
  return list([...damage, ...split(unaffected, ', ').filter((condition) => !(condition === 'poisoned' && damage.includes('poison')))]);
}

export const details = (block) => [
  ['Speed', block.speed], ['Saves', block.saves], ['Weak to', block.vulnerable], ['Resists', list(split(block.resists, '; '))], ['Immune to', immunities(block)],
  ['Senses', block.senses], // languages are with their gear, as the block only says how many
].filter(([, value]) => value);
