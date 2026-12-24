# The DnD Toolkit

One-shots, encounters, NPCs, maps and characters under one roof. Each tool is still a project of its own. This one copies them in, puts a bar across the top to move between them, and has a front page that lists everything saved in any of them.

## Run it locally

Needs Node 20.12 or later and has no dependencies.

```
npm start     # http://localhost:4178 (set PORT or HOST to change)
npm test
```

## Backups

Everything the tools save is only in the browser it was saved in. On the front page:

- **Back up** (`B`) downloads one file with everything saved in every tool, notes, opened map files and the map left open in the toolbox. Settings such as dark mode are not in it. The file isn't encrypted, so anybody who has it can read the notes.
- **Restore** (`R`) adds a backup to what is in this browser. Nothing here is replaced or removed. What is already here is skipped, two sets of notes on the same thing are joined, and a map that is different here is added beside it. If there isn't room for all of it, nothing is changed.

The code is `public/toolkit/backup.js`.

## Changing a tool

`public/one-shot/`, `encounter/`, `npc/`, `map/`, `character/` and `kit/` are copies. **Don't change them here.** Change the tool in its own project, then:

```
npm run sync           # copies everything that has changed, and runs every project's tests
```

The projects have to be in the folder beside this one. It copies the encounter, NPC and map makers into the one-shot maker, then every tool into here. It never pulls, commits or pushes, and it stops before copying anything if:

- a project is missing commits from its branch on GitHub or the main one, as an old copy would replace a newer one. Pull or merge first.
- `public/kit/` isn't the same in the one-shot, encounter and NPC makers. Copy the right version across. The map maker's has changes of its own, so it isn't checked.

For only the last step, without the checks:

```
npm run update-tools   # copies what has changed
npm run check-tools    # only says what would change
```

## Adding a tool

1. Make it as a static site: a project beside this one with `public/index.html` and `public/favicon.svg`. "Making another app like this" in the README of Rapid One-Shot Maker says how to start one with the same look.
2. Add it to `public/toolkit/tools.js`, which explains each field:

   ```js
   {
     id: 'loot',
     name: 'Loot',
     summary: 'What is in the chest.',
     project: 'rapid_loot_maker',
     saved: [{ key: 'saved-loot' }], // the name it gives createSaved, if it saves anything
     keeps: [{ key: 'loot-notes', kind: 'notes' }], // anything else to back up
   },
   ```
3. Run `npm run update-tools`, then `npm test`. It is now on the bar in every tool, and on the front page.

What a tool has to do to fit:

- Links in its HTML can start with `/`, as they are moved to its folder. In its JavaScript and CSS they have to be relative. If one can't be, list it under `replace`.
- All the tools share one address, and so one `localStorage`. Anything a tool keeps needs a name that no other tool uses. `theme` is shared on purpose, so dark mode follows you around.
- `public/_headers` only allows scripts, styles and fonts from this site.

## How it fits together

- Each tool is a normal page at its own address, such as `/npc/?seed=…`, and not a frame. So links, the Back button, printing and full screen all work as they do in the tool by itself.
- `scripts/update-tools.js` makes the copies and adds the bar to their HTML, so there is no build step when deploying. It also swaps each tool’s copy of the font for the one in `public/kit/`, and lists each page’s modules, so that changing tool is quick and nothing jumps.
- A one-shot can use saved NPCs, encounters and maps, from dropdowns on its tabs. That is part of Rapid One-Shot Maker (`public/saved.js` there), and only has anything to offer here, where the tools share storage.
- `public/toolkit/home.js` reads what each tool has saved. It only changes it to restore a backup.

## Hosting

Set up for Cloudflare Workers, like the tools, in `wrangler.jsonc`. Only `public/` is uploaded. It has not been deployed yet.

What was saved on the tools' own sites stays there, as browsers keep each site's storage apart. To bring something over, open its link and change the start of the address to the toolkit's, then save it again. For a map from the toolbox, download the map file and open it here.

The tools' JSON APIs are not part of this. Run a tool's own project for its API.

Handjet is used under the SIL Open Font License (`public/kit/fonts/handjet-LICENSE.txt`). Each tool has its own SRD credit, which has to stay there.
