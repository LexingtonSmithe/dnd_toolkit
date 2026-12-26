// Every tool in the toolkit, in the order they are shown. To add one, make public/<id>/, add it here and run `npm run pages`.
//
//   id       its folder in public/, and its address: 'npc' is at /npc/
//   name     on the rail and the front page
//   plural   for more than one of what it makes, on the front page
//   kind     what it is listed under: 'Adventure', 'People' or 'Places'. Tools of a kind go next to each other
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
    plural: 'One-Shots',
    kind: 'Adventure',
    summary: 'A five-room adventure, with its fights, people and map already made.',
    saved: [{ key: 'saved-one-shots' }],
    keeps: [{ key: 'one-shot-notes', kind: 'notes' }],
  },
  {
    id: 'encounter',
    name: 'Encounter',
    plural: 'Encounters',
    kind: 'Adventure',
    summary: 'A balanced fight for your party, with a stat block for every enemy.',
    saved: [{ key: 'saved-encounters' }],
  },
  {
    id: 'npc',
    name: 'NPC',
    plural: 'NPCs',
    kind: 'People',
    summary: 'Somebody to meet: how to play them, what they want and what they hide.',
    saved: [{ key: 'saved-npcs' }],
    keeps: [{ key: 'npc-notes', kind: 'notes' }],
  },
  {
    id: 'character',
    name: 'Character',
    plural: 'Characters',
    kind: 'People',
    summary: 'Roll a character, keep the parts you like and level them up.',
    saved: [{ key: 'saved-characters' }],
  },
  {
    id: 'map',
    name: 'Map',
    plural: 'Maps',
    kind: 'Places',
    summary: 'Draw a battle map, or start from a dungeon, cave, town or forest.',
    saved: [
      { key: 'toolbox-saved', hash: { module: 'toolbox/map-file.js', call: 'writeLink', field: 'map' } },
      { key: 'saved-maps', path: 'generator/' },
    ],
    keeps: [{ key: 'opened-maps', kind: 'files' }, { key: 'toolbox-map', kind: 'open', into: 'toolbox-saved' }],
  },
  {
    id: 'shop',
    name: 'Shop',
    plural: 'Shops',
    kind: 'Places',
    summary: 'A shop or a tavern: who runs it, what it sells and for how much.',
    saved: [{ key: 'saved-shops' }],
    keeps: [{ key: 'shop-notes', kind: 'notes' }],
  },
  {
    id: 'world',
    name: 'World Map',
    plural: 'World Maps',
    kind: 'Places',
    summary: 'Paint lands and seas, then add forests, rivers, roads and towns.',
    saved: [{ key: 'world-saved', hash: { module: 'world-file.js', call: 'writeLink', field: 'map' } }],
    keeps: [{ key: 'world-map', kind: 'open', into: 'world-saved' }],
  },
];

// Tools that aren't made yet, from TODO.md. The front page and the rail list them after the tools of the same kind, and
// they lead to the page in public/soon/, where each has an icon. Take one out when its tool goes in above.
export const PLANNED = [
  { id: 'campaign', name: 'Campaign', kind: 'Adventure', summary: 'Keep a whole story, and everything in it, in one place.' },
  { id: 'villain', name: 'Villain', kind: 'People', summary: 'Their motives, plans, organisation and minions.' },
  { id: 'location', name: 'Location', kind: 'Places', summary: 'Somewhere rich enough to spend a session in.' },
];
