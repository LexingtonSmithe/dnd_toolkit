# The one-shot maker

Generates five-room D&D one-shots: an entrance with something guarding it, a challenge, a trick or setback, a climax, and a reward or twist. Any of them can be more than one kind of thing, so the way in might be a fight, a person, a puzzle or a ring of fire. Keep the parts you like and change the rest.

The generator is in `public/one-shot/generator/`.

## The site

- **Generate** makes a new one. Anything picked under Options, or locked, is kept.
- **Lock** keeps the quest, setting, enemies, villain or hazard when you generate again. The hook, the time of day and the kind of each room can be fixed under Options.
- **New**, beside each of those, rolls just that one again and unlocks it. A new setting keeps the enemies and hazard if they suit it, and the line at the top says if they had to change. A new villain is a different person as well as a different kind.
- **Level**: change the number in the circle (1, 3, 5, 10 or 15). Players, danger and threat can be changed in the boxes under the title. The story stays the same.
- **Tabs**: the first is the setup, with the intro, the premise and the quest giver. Then there is one for each room, with everything needed to run it: what to read out, what happens, then the enemies and people. Both outros are with the ending.
- **Stat blocks**: each enemy has what you need in a fight: AC, HP, speed, modifiers, saves, defences, senses, then what it can do. Nothing is listed twice, and how many there are is in the room description.
- **Dice**: click anything with a dotted underline to roll it. The result shows in the line at the top.
- **Saved in the other tools**: there are dropdowns for using what you have saved. An NPC can be the quest giver, the villain or who they meet in room 2. An encounter’s enemies can be in room 1, 3 or 4, whatever its theme. A map can be on the Map tab. Generate keeps them.
- **Notes**: at the end of room 5, kept in this browser for each one-shot.
- **Map**: a battle map for the setting, on a grid of 5 ft squares, with rooms 1 to 5 to match the tabs. **Another map** swaps it for the setting’s other one. **Change it in Rapid Map Maker** opens a copy there, to redraw, save or download. Older links that made a map with the map generator still show it.
- **Swap a room**: use the dropdown to choose a particular entry, or the button beside it to roll another. Each person has a button to roll somebody new.
- **Title**: click it to type your own.
- **Print** opens a page for laying out the print. Tick the boxes to include, drag them around or on to a new page, and drag a corner to resize them. Lines show when an edge is level with another box. **Borders** changes the lines around the boxes. **Download**, **PDF** goes the same way. **Image (PNG)** saves everything in the starting layout as one picture, with its pages side by side. The layout is kept for each one-shot until the browser tab is closed.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P`, `I` or `M`), `P` lay out a print, `M` dark or light mode. On the print page, `P` prints, `R` resets the layout and `B` goes back.

Links store a seed and your choices, so changing the library can change what an old link shows. Saved one-shots are also kept as they were, map included, until you change something. A map you drew yourself is the exception: changes you make to it show up in the one-shot.

## How threat scales

`level` and `danger` set the size of the fights, the DCs and the damage. `level` sets the gold. `threat` decides where the danger comes from:

| Threat | Enemy strength | Instead |
| --- | --- | --- |
| `enemies` | 100% | |
| `balanced` | 85% | The climax room hurts one character every other round |
| `damage` | 70% | Enemy hits do extra damage |
| `environment` | 70% | Stronger hazards, and the climax room hurts two characters every round |
| `risk` | 70% | Five-round countdown |

Who is in a fight and how hard it is come from the encounter maker, as below. XP is never shown. A fight before the climax is one danger step easier, and the climax has a leader with followers wherever the numbers allow it. Hazard damage, DCs, gold and the threat split are house numbers, in `levels.js` and `threats.js` in `public/one-shot/generator/library/`.

## Changing the content

Everything but the enemies and people is in `public/one-shot/generator/library/`. Add an entry and reload, and it appears on the page. For a new level preset, add it to `levels.js`.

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
- `signs.js` has how each quest shows itself: something to notice in rooms 1 and 3, what it looks like in room 4, and what the villain says about it. Its first lines explain each field. A new quest needs an entry there. Villains also have a `because` in `villains.js`, for when somebody asks them why.
- `not` on a scene in any room lists the settings where it couldn't happen, and `notFor` lists the enemies it makes no sense with. Times of day can have `notFor` too.
- `outside` on a scene has the wording for when that room is in the open air, and `places` has wording for particular settings. `{{alone}}` goes after a door in room 2, and explains why nobody can walk round it outdoors.
- The time of day can be anything, so a scene can't count on daylight or darkness.
- `wits: true` on an entry means it needs enemies who can think and talk. Factions marked `mindless` never get it, and nor do groups with nobody who can talk at that level. `only` on a faction lists the settings it lives in, and an enemy that `swims` needs deep water.
- New enemies go in the encounter maker, as below.

## The enemies

Enemies, stat blocks and balancing come from the [encounter maker](encounter.md), in `public/encounter/encounters/`. Themes are only for fights saved there: a one-shot’s own fights use the groups of creatures. A new enemy in one of those groups would change what older links make, so list it in `SAVED_ONLY` in `public/one-shot/generator/encounter.js`. Rooms, tactics, hazards and villains are from here: `public/one-shot/generator/encounter.js` fits a fight to its room.

## The people

People come from the [NPC maker](npc.md), in `public/npc/npcs/`. It only makes ordinary people. `npc` in `oneshot.js` picks out the fields to keep and adds a role, and wants and secrets are always from the story here. Villains also get their kind, name and mood from `villains.js`. To use another field, such as `past`, add it there and to `personBox` in `app.js` and `person` in `markdown.js`.

## The maps

`public/one-shot/ready-made-maps.js` has the maps for each setting. It is made from the map files in `ready-made-maps/`, called `<setting>-<number>.json` after the ids in `settings.js`. To add or change one, draw it in the map maker, download the map file into that folder under its name, and run `npm run ready-made-maps`. If a setting has several, the seed picks one, and **Another map** goes through the rest. **A new setting needs a map**, with rooms numbered 1 to 5 and a way in, or the tests fail.

Links from before those maps use the map generator, in `public/map/maps/`.

## What comes from the other tools

`public/one-shot/saved.js` lists what the other tools have saved in this browser. People and fights go in the address as their own links do, and are made again from that by the same code. Somebody whose finished version was saved is used as they were. A map drawn in the toolbox is too big for that, so the address only has its id, and it only works in the browser it is saved in.

The story still decides what a saved NPC wants and hides here, with their own underneath. A saved fight brings its enemies, what they want and its twist. How it starts, where it is and its hazard are from the one-shot.

## Scripts and links

- `rerolls=guardian:1,reward:2` in a link rolls single parts again and leaves the rest alone.
- `guardianPick`, `challengePick`, `setbackPick`, `climaxPick` and `rewardPick` swap in one entry.
- `patronNpc`, `villainNpc` and `personNpc` use somebody from the NPC maker, and `guardianFight`, `setbackFight` and `climaxFight` the enemies from the encounter maker. Each is what comes after the `?` in a link from there, encoded, such as `patronNpc=seed%3Dabc123`.

The SRD credit at the foot of the page, and in the downloads, has to stay there.
