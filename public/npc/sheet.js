// How a person is laid out, for the page and the Markdown download. Each window has a title and its lines, and `true` gives it the whole row.
export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const stop = (text) => (/[.?!”]$/.test(text) ? text : `${text}.`);

export const WINDOWS = [
  ['First impression', ['doing', 'greeting']],
  ['How to play them', ['voice', 'habit', 'trait', 'flaw']],
  ['Looks', ['height', 'build', 'years', 'face', 'eyes', 'hair', 'clothes', 'grooming', 'smell', 'look'], true],
  ['Gear and languages', ['weapons', 'armour', 'magic', 'languages', 'money', 'carries'], true],
  ['What drives them', ['want', 'secret', 'fear']],
  ['Their life', ['past', 'bond', 'reason']],
];

export const lineOf = (npc, key) => stop(capital(npc[key]));
export const summary = (npc) => `${npc.age.id === 'adult' ? '' : `${npc.age.name} `}${npc.age.id === 'adult' ? npc.ancestry.name : npc.ancestry.name.toLowerCase()} ${npc.occupation}`;
