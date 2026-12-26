# The DnD Toolkit

Seven tools for D&D under one roof, with a rail down the side to move between them and a front page that lists everything saved in any of them. Plain HTML, CSS and JavaScript: no build step, no server and no dependencies. Everything is made in the browser.

| Tool | Address | What it does |
| --- | --- | --- |
| [One-Shot](docs/one-shot.md) | `/one-shot/` | A five-room adventure, with its fights, people and map |
| [Encounter](docs/encounter.md) | `/encounter/` | A balanced fight for any party, with stat blocks |
| [NPC](docs/npc.md) | `/npc/` | Somebody to meet: how to play them, what they want and what they hide |
| [Map](docs/map.md) | `/map/` | Battle maps to draw, generate, print and show on a screen |
| [Shop](docs/shop.md) | `/shop/` | Shops and taverns: their stock or menu, their prices and who is behind the counter |
| [World Map](docs/world.md) | `/world/` | Lands and seas to paint, with forests, rivers, roads and towns |
| [Character](docs/character.md) | `/character/` | Characters to roll, change and level up |

Each page above says how to use the tool, and how to change what it makes.

## Run it locally

Needs Node 20.12 or later.

```
npm start     # http://localhost:4178 (set PORT or HOST to change)
npm test
```

## Where things are

- `public/` is the whole site. Each tool has a folder, which is also its address.
- `public/kit/` is what they share: the look, dark mode, shortcuts, saved lists, dice, print pages, PNG pictures and the random numbers behind every link.
- `public/kit/items/` is every item with what it costs, mundane and magic, for any tool to use. [Its page](docs/items.md) explains it.
- `public/toolkit/` is the front page, the rail, the foot of each page and backups. `tools.js` lists the tools.
- `public/soon/` is the page for tools that aren't made yet, which are listed at the end of `tools.js`.
- `test/` has a folder for each tool, and `toolkit.test.js` for what is about all of them.
- `TODO.md` is what to build next, and what was decided against.
- `scripts/` writes the files that are made from others. The server in `src/` is only for running it locally.

The tools use each other's code directly. The one-shot maker makes its enemies with `public/encounter/encounters/`, its people with `public/npc/npcs/` and older maps with `public/map/maps/`. The shop maker gets its shopkeepers from `public/npc/npcs/` and its stock from `public/kit/items/`. **So a change to one of those can change what an old one-shot or shop link makes**, as well as the tool's own links: they store a seed and choices, not the result.

Anything saved also keeps its finished result (`public/kit/keep.js`), so it opens exactly as it was, whatever changes since. Changing something on it makes it again with the generators as they are now, except for a character's name and money. What a page draws from is therefore a format to look after: if a new version can't draw an old result, the item is made again from its choices. Maps from the old map generator only keep their choices.

| After changing | Run |
| --- | --- |
| `tools.js`, or what a page's JavaScript imports | `npm run pages`, which writes the rail and foot on each page and lists its modules, so that nothing jumps |
| A map in `ready-made-maps/` | `npm run ready-made-maps` |
| Which creatures the encounter maker uses | `npm run statblocks:encounter` (needs the internet) |
| Which stat blocks NPCs use | `npm run statblocks:npc` (needs the internet) |
| How `scripts/fetch-items.js` reads the open rules | `npm run items` (needs the internet) |

The tests fail if one of the first two was forgotten.

## Backups

Everything the tools save is only in the browser it was saved in. At the foot of every page but the two map makers’, which fill the window:

- **Back up** (`B` on the front page) downloads one file with everything saved in every tool, notes, opened map files and the map left open in the toolbox. Settings such as dark mode are not in it. The file isn't encrypted, so anybody who has it can read the notes.
- **Restore** (`R` on the front page) adds a backup to what is in this browser. Nothing here is replaced or removed. What is already here is skipped, two sets of notes on the same thing are joined, and a map that is different here is added beside it. If there isn't room for all of it, nothing is changed.

What goes in a backup is `public/toolkit/backup.js`, and the buttons are `backups.js`.

## Adding a tool

1. Make `public/<id>/` with an `index.html` and a `favicon.svg`. Start from the encounter maker's page: keep the ids, and put anything particular to the new tool in its own `style.css` and `app.js`. From the kit it can use:

   - `kit.css`: the look. Black and white, Handjet, framed windows, command bar, locks, tabs and dark mode.
   - `sheet.css`: how that fits smaller screens, and paper if it is printed with the browser's own command.
   - `print.js` and `print.css`: the page for laying out a print. The tool's own `layout.js` lists what can go on it.
   - `kit.js`: the behaviour. Status line, shortcuts, download menu, mode button, tabs, lock rows, typed title and saved list.
   - `dice.js`: dice to click in any text.
   - `random.js`: random numbers that are always the same for the same seed. Changing it changes what every old link makes.
   - `theme.js`: load it in the head, so dark mode doesn't flash white.
2. Add it to `public/toolkit/tools.js`, which explains each field, and take it out of `PLANNED` there if it was in it:

   ```js
   {
     id: 'loot',
     name: 'Loot',
     plural: 'Loot',
     kind: 'Adventure', // what it is listed under
     summary: 'What is in the chest.',
     saved: [{ key: 'saved-loot' }], // the name it gives createSaved, if it saves anything
     keeps: [{ key: 'loot-notes', kind: 'notes' }], // anything else to back up
   },
   ```
3. Run `npm run pages`, then `npm test`. It is now on the rail in every tool, and on the front page.

What a tool has to do to fit:

- `npm run pages` writes the rail, with dark mode and the saved list, and the start of the `<footer>`. The tool’s own credits go after that. Commands that are used less go in `#extra`, which is behind a More button on a phone.
- The rail takes 224px from windows of 1100px and up, so add that to any `max-width` over 876px in the tool’s own styles.
- Links in its HTML start with `/<id>/`, or `/kit/` for what is shared. In its JavaScript they are relative.
- All the tools share one address, and so one `localStorage`. Anything a tool keeps needs a name that no other tool uses. `theme` is shared on purpose, so dark mode follows you around.
- `public/_headers` only allows scripts, styles and fonts from this site, and nothing inline.

## Hosting

Live at **https://dnd-toolkit.lexington-smithe.workers.dev**, on Cloudflare Workers, as `wrangler.jsonc` says. Only `public/` is uploaded, and changes only go live when deployed. From this folder:

```powershell
npx wrangler@4.40.0 deploy
```

That version of wrangler works with Node 20. The newest needs Node 22. If it isn't signed in to Cloudflare, it opens the browser to ask. Add `--dry-run` to check everything without deploying.

## Where it came from

Each tool was a project of its own, with its own site: Rapid One-Shot Maker, Rapid Encounter Maker, Rapid NPC Maker, Rapid Map Maker and Rapid Character Maker. Their whole histories are in this one. The old sites were taken down on 25/12/2026.

An old link still works if the start of its address is changed to the toolkit's: `/npc/?seed=…` for the NPC maker, and so on.

## Licences

- Rules text and stat blocks are from the System Reference Document 5.1, and the XP budgets from 5.2.1, by Wizards of the Coast LLC, under CC BY 4.0. The credits at the foot of the tools that use them, and in their downloads, have to stay there.
- The chef's rules follow a page on D&D Wiki, as [the character maker's page](docs/character.md#credits) says.
- Handjet is used under the SIL Open Font License (`public/kit/fonts/handjet-LICENSE.txt`).
