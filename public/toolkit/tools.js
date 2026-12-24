// Every tool in the toolkit, in the order they are shown. To add one, make public/<id>/, add it here and run `npm run pages`.
//
//   id       its folder in public/, and its address: 'npc' is at /npc/
//   name     on the bar and the front page
//   summary  a line about it for the front page
//   saved    what it saves in the browser, for the front page to list. Each is a localStorage key holding a list of
//            { name, summary, query }, where `query` is what goes in the address. `path` is the page to open, if it
//            isn't the first one. For entries with no `query`, `hash` says how to make the end of the link:
//            the `call` that the tool's `module` exports is given the entry's `field`
//   keeps    whatever else has to be in a backup, as { key, kind }. The kinds are 'notes', { seed: text }, 'files',
//            [[id, text]], and 'open', the map being drawn, which is restored `into` the saved ones if another is open
export const TOOLS = [
  {
    id: 'one-shot',
    name: 'One-Shot',
    summary: 'A five-room adventure, with its fights, people and map already made.',
    saved: [{ key: 'saved-one-shots' }],
    keeps: [{ key: 'one-shot-notes', kind: 'notes' }],
  },
  {
    id: 'encounter',
    name: 'Encounter',
    summary: 'A balanced fight for your party, with a stat block for every enemy.',
    saved: [{ key: 'saved-encounters' }],
  },
  {
    id: 'npc',
    name: 'NPC',
    summary: 'Somebody to meet: how to play them, what they want and what they hide.',
    saved: [{ key: 'saved-npcs' }],
    keeps: [{ key: 'npc-notes', kind: 'notes' }],
  },
  {
    id: 'map',
    name: 'Map',
    summary: 'Draw a battle map, or start from a dungeon, cave, town or forest.',
    saved: [
      { key: 'toolbox-saved', hash: { module: 'toolbox/map-file.js', call: 'writeLink', field: 'map' } },
      { key: 'saved-maps', path: 'generator/' },
    ],
    keeps: [{ key: 'opened-maps', kind: 'files' }, { key: 'toolbox-map', kind: 'open', into: 'toolbox-saved' }],
  },
  {
    id: 'character',
    name: 'Character',
    summary: 'Roll a character, keep the parts you like and level them up.',
    saved: [{ key: 'saved-characters' }],
  },
];
