// Every tool in the toolkit, in the order they are shown. To add one, add it here and run `npm run update-tools`.
//
//   id       its folder and address: 'npc' is at /npc/
//   name     on the bar and the front page
//   summary  a line about it for the front page
//   project  the folder of its project, beside this one. Its public/ folder is copied, and needs an index.html
//   saved    what it saves in the browser, for the front page to list. Each is a localStorage key holding a list of
//            { name, summary, query }, where `query` is what goes in the address. `path` is the page to open, if it
//            isn't the first one. For entries with no `query`, `hash` says how to make the end of the link:
//            the `call` that the tool's `module` exports is given the entry's `field`
//   keeps    whatever else has to be in a backup, as { key, kind }. The kinds are 'notes', { seed: text }, 'files',
//            [[id, text]], and 'open', the map being drawn, which is restored `into` the saved ones if another is open
//   replace  changes to make to its files as they are copied, as [file, from, to]. Only for what can't work at another
//            address or beside the other tools. Links in its HTML that start with / are changed without being listed
export const TOOLS = [
  {
    id: 'one-shot',
    name: 'One-Shot',
    summary: 'A five-room adventure, with its fights, people and map already made.',
    project: 'rapid_one_shot_maker',
    saved: [{ key: 'saved-one-shots' }],
    keeps: [{ key: 'one-shot-notes', kind: 'notes' }],
    // A map changed here can be saved here, and then used in a one-shot.
    replace: [['app.js', "MAP_MAKER = 'https://rapid-map-maker.lexington-smithe.workers.dev/';", "MAP_MAKER = '/map/';"]],
  },
  {
    id: 'encounter',
    name: 'Encounter',
    summary: 'A balanced fight for your party, with a stat block for every enemy.',
    project: 'rapid_encounter_maker',
    saved: [{ key: 'saved-encounters' }],
  },
  {
    id: 'npc',
    name: 'NPC',
    summary: 'Somebody to meet: how to play them, what they want and what they hide.',
    project: 'rapid_npc_maker',
    saved: [{ key: 'saved-npcs' }],
    keeps: [{ key: 'npc-notes', kind: 'notes' }],
  },
  {
    id: 'map',
    name: 'Map',
    summary: 'Draw a battle map, or start from a dungeon, cave, town or forest.',
    project: 'rapid_map_maker',
    saved: [
      { key: 'toolbox-saved', hash: { module: 'toolbox/map-file.js', call: 'writeLink', field: 'map' } },
      { key: 'saved-maps', path: 'generator/' },
    ],
    keeps: [{ key: 'opened-maps', kind: 'files' }, { key: 'toolbox-map', kind: 'open', into: 'toolbox-saved' }],
    replace: [['toolbox/toolbox.js', 'location.replace(`/generator/', 'location.replace(`/map/generator/']],
  },
  {
    id: 'character',
    name: 'Character',
    summary: 'Roll a character, keep the parts you like and level them up.',
    project: 'rapid_char_maker',
    saved: [{ key: 'saved-characters' }],
    // The others keep this in another format under the same name, so each would lose the other's choice.
    replace: [['print.js', "'print-borders';", "'print-borders-character';"]],
  },
];
