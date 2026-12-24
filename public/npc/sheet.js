// How a person is laid out, for the page and the Markdown download. Each window has a title and its lines.
export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const stop = (text) => (/[.?!”]$/.test(text) ? text : `${text}.`);

export const WINDOWS = [
  ['First impression', ['doing', 'greeting']],
  ['How to play them', ['voice', 'habit', 'trait', 'flaw']],
  ['Looks', ['height', 'build', 'years', 'face', 'eyes', 'hair', 'clothes', 'grooming', 'smell', 'look']],
  ['What drives them', ['want', 'secret', 'fear']],
  ['Their life', ['occupation', 'past', 'bond']],
  ['What the party can get', ['reason', 'knows', 'offers', 'carries']],
];

/** Quest givers aren't there themselves, so theirs says why they care. */
export const labelFor = (key, label, npc) => (key === 'reason' && npc.role.id === 'patron' ? 'Why they care' : label);
export const lineOf = (npc, key) => stop(capital(npc[key]));
export const summary = (npc) => `${npc.age.id === 'adult' ? '' : `${npc.age.name} `}${npc.age.id === 'adult' ? npc.ancestry.name : npc.ancestry.name.toLowerCase()} ${npc.occupation}`;
