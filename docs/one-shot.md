# Rapid One-Shot Maker

Generates five-room D&D one-shots: an entrance with something guarding it, a challenge, a trick or setback, a climax, and a reward or twist. Any of them can be more than one kind of thing, so the way in might be a fight, a person, a puzzle or a ring of fire. Keep the parts you like and change the rest. It looks and works like Rapid Character Maker.

The generator is in `public/generator/`. The site runs it in the browser, so it needs no build step and no server, and the JSON API runs the same code.

## Run it locally

Needs Node 20.12 or later and has no dependencies.

```
npm start     # http://localhost:4173 (set PORT or HOST to change)
npm test
```

## The site

- **Generate** makes a new one. Anything picked under Options, or locked, is kept.
- **Lock** keeps the quest, setting, enemies, villain or hazard when you generate again. The hook, the time of day and the kind of each room can be fixed under Options.
- **Level**: change the number in the circle (1, 3, 5, 10 or 15). Players, danger and threat can be changed in the boxes under the title. The story stays the same.
- **Tabs**: the first is the setup, with the intro, the premise and the quest giver. Then there is one for each room, with everything needed to run it: what to read out, what happens, then the enemies and people. Both outros are with the ending.
- **Stat blocks**: each enemy has what you need in a fight: AC, HP, speed, modifiers, saves, defences, senses, then what it can do. Nothing is listed twice, and how many there are is in the room description.
- **Dice**: click anything with a dotted underline to roll it. The result shows in the line at the top.
- **Saved in the other tools**: in The DnD Toolkit, where the tools share one address, there are dropdowns for using what you have saved. An NPC can be the quest giver, the villain or who they meet in room 2. An encounter’s enemies can be in room 1, 3 or 4, whatever its theme. A map can be on the Map tab. Generate keeps them. On this site by itself there is nothing saved to choose from, but links that use them still work.
- **Notes**: at the end of room 5, kept in this browser for each one-shot.
- **Map**: a battle map for the setting, on a grid of 5 ft squares, with rooms 1 to 5 to match the tabs. **Another map** swaps it for the setting’s other one. **Change it in Rapid Map Maker** opens a copy there, to redraw, save or download. Older links that made a map with the map generator still show it.
- **Swap a room**: use the dropdown to choose a particular entry, or the button beside it to roll another. Each person has a button to roll somebody new.
- **Title**: click it to type your own.
- **Print** opens a page for laying out the print. Tick the boxes to include, drag them around or on to a new page, and drag a corner to resize them. Lines show when an edge is level with another box. **Borders** changes the lines around the boxes. **Download**, **PDF** goes the same way. **Image (PNG)** saves everything in the starting layout as one picture, with its pages side by side. The layout is kept for each one-shot until the browser tab is closed.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P`, `I` or `M`), `P` lay out a print, `M` dark or light mode. On the print page, `P` prints, `R` resets the layout and `B` goes back.

Links and saved one-shots store a seed and your choices, so changing the library can change what an old link shows.

## Hosting

Live at **https://rapid-one-shot-maker.lexington-smithe.workers.dev**, on Cloudflare Workers, as `wrangler.jsonc` says. Only `public/` is uploaded, and changes only go live when deployed. From this folder:

```powershell
npx wrangler@4.40.0 deploy
```

That version of wrangler works with Node 20. The newest needs Node 22. If it isn't signed in to Cloudflare, it opens the browser to ask. Add `--dry-run` to check everything without deploying.

Security headers are set in `public/_headers`. The JSON API is not part of the hosted site.

## Local JSON API

`npm start` also serves the generator as an API.

| Endpoint | Returns |
| --- | --- |
| `GET` or `POST /api/v1/oneshots` | A full one-shot |
| `GET` or `POST /api/v1/encounters` | One fight, from party level, size, danger and setting |
| `GET` or `POST /api/v1/maps` | One battle map, as rows of squares with a legend, its rooms and the way in |
| `GET` or `POST /api/v1/maps/svg` | The same map as an SVG picture |
| `GET /api/v1/options` | Every option and its allowed values |
| `GET /api/v1/scripts` | The intro and outro templates |
| `GET /api/v1/openapi.json` | OpenAPI 3 description |

For example, `/api/v1/encounters?level=5&partySize=4&danger=high&setting=lava-caves`. Leave an option out, blank or `random` and it is rolled. Unknown values return a 400 error.

- `rerolls=guardian:1,reward:2` rolls single parts again and leaves the rest alone.
- `guardianPick`, `challengePick`, `setbackPick`, `climaxPick` and `rewardPick` swap in one entry. Each room lists its own under `choice`.
- `patronNpc`, `villainNpc` and `personNpc` use somebody from Rapid NPC Maker, and `guardianFight`, `setbackFight` and `climaxFight` the enemies from Rapid Encounter Maker. Each is what comes after the `?` in a link from there, encoded, such as `patronNpc=seed%3Dabc123`.
- `introTemplate` and `outroTemplate` replace the scripts.

### Maps

For example, `/api/v1/maps?width=40&height=25&environment=indoors&origin=construct&rooms=6`. The README of Rapid Map Maker explains the options, what comes back, the steps in `edits` and map files.

## The map maker

`public/maps/` is a copy of the map generator from the Rapid Map Maker project, for the API and older links. `public/toolbox/` has the parts of its toolbox that read and draw a map. **Don’t change them here**: change them there, then run `npm run update-maps`, which finds that project if it is in the folder beside this one.

`public/ready-made-maps.js` has the maps for each setting, and comes from `ready-made-maps/` there in the same way. The files are called `<setting>-<number>.json`, after the ids in `settings.js`. To add or change one, draw it in the toolbox, save the map file into that folder under its name, and run `npm run update-maps`. If a setting has several, the seed picks one, and **Another map** goes through the rest. **A new setting needs a map**, with rooms numbered 1 to 5 and a way in, or the tests fail.

## How threat scales

`level` and `danger` set the size of the fights, the DCs and the damage. `level` sets the gold. `threat` decides where the danger comes from:

| Threat | Enemy strength | Instead |
| --- | --- | --- |
| `enemies` | 100% | |
| `balanced` | 85% | The climax room hurts one character every other round |
| `damage` | 70% | Enemy hits do extra damage |
| `environment` | 70% | Stronger hazards, and the climax room hurts two characters every round |
| `risk` | 70% | Five-round countdown |

Who is in a fight and how hard it is come from Rapid Encounter Maker, as below. XP is never shown. A fight before the climax is one danger step easier, and the climax has a leader with followers wherever the numbers allow it. Hazard damage, DCs, gold and the threat split are house numbers, in `levels.js` and `threats.js` in `public/generator/library/`.

## Changing the content

Everything but the enemies and people is in `public/generator/library/`. Add an entry and reload, and it appears on the site. Restart the server for the API. For a new level preset, add it to `levels.js`.

- Each room has several kinds:

  | Room | Kinds | Where |
  | --- | --- | --- |
  | 1 | fight, social, puzzle, obstacle | `guardianTactics` in `rooms.js`, the rest in `entrances.js` |
  | 2 | obstacle, social, puzzle, hard choice | `obstacles`, `roleplay`, `puzzles` and `choices` |
  | 3 | trap, trick, setback, hard choice, surprise fight | `type` in `setbacks` |
  | 4 | fight, against the clock, confrontation, disaster | `type` in `climaxTactics` (blank is a fight) |
  | 5 | treasure, revelation, twist | `type` in `rewards` |

  `rollShape` in `oneshot.js` picks the kinds. There are always one or two fights, and no room is the same kind as the one before it. That only holds until a kind is chosen or a room is rolled again.
- Room 2 has `obstacles` (skill checks as a group), `roleplay` (social, one person or a `crowd`) and `puzzles`. Each has something to `read` out, ways through and a cost. Setbacks and endings have a `read` too. Put [[double brackets]] round whatever should be underlined.
- People come from the NPC maker, as below: their names, ancestries, occupations, looks, moods, voices and habits. The one-shot decides the rest.
- Nobody wants or hides anything that isn't in the story. `stakes.js` has the quest giver's side: a line for the intro, a want, a secret and the room where it turns up. Each social challenge in `rooms.js` has a `person` with their own (unless it is a `crowd`, or in `entrances.js`), and `villains.js` has the villain's: why they are doing it, by kind of villain, what they hide and what they say.
- `trap: true` on a setback means somebody set it, so it always comes with one from `traps.js`. Those have to work in every setting.
- One hazard runs through the whole one-shot. In `hazards.js`, `seen` has a line for each of rooms 1 to 4. Weather is only felt in the rooms listed under a setting's `outdoors`, and only heard in the others. With `traps`, room 3 and one or two others each get a different trap. `none` leaves it out and is never rolled. Setbacks that mention `{{hazard}}` have `calm` wording for that.
- Each quest in `goals.js` has its own `win` and `lose` for the outros. `fate` says what losing does to the party (`die`, `watch` or `live`), and `scripts.js` has an outro for each.
- `not` on a scene in any room lists the settings where it couldn't happen, and `notFor` lists the enemies it makes no sense with. Times of day can have `notFor` too.
- `outside` on a scene has the wording for when that room is in the open air, and `places` has wording for particular settings. `{{alone}}` goes after a door in room 2, and explains why nobody can walk round it outdoors.
- The time of day can be anything, so a scene can't count on daylight or darkness.
- `wits: true` on an entry means it needs enemies who can think and talk. Factions marked `mindless` never get it, and nor do groups with nobody who can talk at that level. `only` on a faction lists the settings it lives in, and an enemy that `swims` needs deep water.
- New enemies go in Rapid Encounter Maker, as below.

## The enemies

`public/encounters/` is a copy of the generator from Rapid Encounter Maker, which is a project of its own. **Change it there, then run `npm run update-encounters`.** It looks for `rapid_encounter_maker` beside this project, or give it the path: `npm run update-encounters -- path/to/rapid_encounter_maker`.

Enemies, stat blocks and balancing come from there. Themes are only for fights saved there: a one-shot’s own fights use the groups of creatures. A new enemy in one of those groups would change what older links make, so list it in `SAVED_ONLY` in `public/generator/encounter.js`. Rooms, tactics, hazards and villains are from here: `public/generator/encounter.js` fits a fight to its room.

## The people

`public/npcs/` is a copy of the generator from Rapid NPC Maker, which is a project of its own. **Change it there, then run `npm run update-npcs`.** It looks for `rapid_npc_maker` beside this project, or give it the path: `npm run update-npcs -- path/to/rapid_npc_maker`.

It only makes ordinary people. `npc` in `oneshot.js` picks out the fields to keep and adds a role, and wants and secrets are always from the story here. Villains also get their kind, name and mood from `villains.js`. To use another field, such as `past`, add it there and to `personBox` in `app.js` and `person` in `markdown.js`.

## What comes from the other tools

`public/saved.js` lists what the other tools have saved in this browser. People and fights go in the address as their own links do, and are made again from that by `public/npcs/` and `public/encounters/`, so keep those up to date. A map drawn in the toolbox is too big for that, so the address only has its id, and it only works in the browser it is saved in.

The story still decides what a saved NPC wants and hides here, with their own underneath. A saved fight brings its enemies, what they want and its twist. How it starts, where it is and its hazard are from the one-shot.

## Making another app like this

Copy `public/kit/` into it. Nothing in there is about one-shots. `public/dice.js`, `public/stats.js` and `public/statblock.js` can go too, if it needs them.

- `kit.css`: the look. Black and white, Handjet, framed windows, command bar, locks, tabs and dark mode.
- `sheet.css`: how that fits smaller screens, and paper if it is printed with the browser's own command.
- `print.js` and `print.css`: the page for laying out a print. `layout.js` is this app's list of what can go on it. Anything new on a tab is picked up by itself.
- `kit.js`: the behaviour. Status line, shortcuts, download menu, mode button, tabs, lock rows, typed title and saved list.
- `theme.js`: load in the head, so dark mode doesn't flash white.

Start from this app's `index.html`, keep the ids, and put anything particular to the new app in its own `style.css` and `app.js`.

Handjet is used under the SIL Open Font License (`public/kit/fonts/handjet-LICENSE.txt`). The SRD credit at the foot of the site, and in the downloads, has to stay there.
