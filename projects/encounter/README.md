# Rapid Encounter Maker

Makes one balanced group of enemies for D&D, for up to 8 players from level 1 to 20. Say how many players there are, their levels, how hard it should be, what the enemies are like and what mix of them you want. Then add or remove enemies while it tells you what that does.

It only does the enemies. Where the fight is, how it starts and what goes wrong are for Rapid One-Shot Maker.

## Run it locally

Needs Node 20.12 or later and has no dependencies.

```
npm start     # http://localhost:4177 (set PORT or HOST to change)
npm test
```

## The site

- **Generate** rolls new enemies for the same party.
- **Players**, **Level**, **Danger**, **Theme** and **Mix** change the fight on the spot. For a party that isn't all the same level, pick **Mixed** under Level, and each player gets a level of their own.
- **Theme** is what the enemies have in common. The broad ones, such as Deep Winter, Haunted House or An Army on the March, have many kinds of creature in them. Under those is each group by itself, such as goblins or devils.
- **Mix** is a leader and followers, a few equals, a crowd, or one big enemy.
- **Enemies**: use − and + to change how many there are, or add any others. The rating follows, and says what it would take to make the fight easier or harder. **Lock** keeps the enemies while you change the players or their levels, and changing them by hand locks them. **Generate**, or another danger, theme or mix, goes back to rolling.
- **Dice**: click anything with a dotted underline to roll it.
- **Print** opens a page for laying out the print, and **Download**, **PDF** goes the same way. **Image (PNG)** saves everything in the starting layout as one picture, with its pages side by side.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P`, `I` or `M`), `P` lay out a print, `M` dark or light mode.

Saved fights keep their enemies. Links store a seed, so changing the library can change what an old link shows, unless its enemies are locked. Links from when this also chose a place, a start and a twist still open, without those.

## How it is balanced

- **The size of a fight** is the XP of everybody in it, against the budget for each character in the System Reference Document 5.2.1, added up over their own levels. **Easy**, **Medium** and **Hard** are its low, moderate and high. **Deadly** is a house rule: up to 1.3 times a hard fight.
- **Most enemies** are 2 for each player, or 3 for a party of one. Nothing is included that is too weak to matter.
- **No single enemy** has a challenge rating above the party's level up to level 4, 2 above up to level 10, and 3 above from there. This is a house rule as well, so that nobody drops before their first turn. For mixed levels it goes by the average, rounded down, and the sheet says if an enemy is too strong for the lowest.
- **One big enemy** has to be worth as much as a whole group, so if nothing within that limit is enough, it can go 3 above it, or 1 above at levels 1 and 2. The sheet then says that it is risky. It is only for when that mix is asked for. If no single enemy fits even then, as for most deadly fights for five or more players, the sheet says so and gives another mix.
- **A theme** that has nothing of the right size gives its nearest, and the sheet says so. That is mostly for a party of one, and for single groups of creatures at levels that don't suit them.
- **What isn't counted**: the place, surprise, magic items, tired parties and very good tactics.

The numbers are checked by tests. They haven't been playtested.

## Adding a theme or an enemy

Themes are in `public/encounters/library/themes.js` and groups of creatures in `factions.js` beside it. A new enemy needs a line in `descriptions.js`, and then `npm run statblocks` fetches its stat block from the open rules. `npm test` says if a theme can't make a fight for four players at some level.

## Use it in another project

`public/encounters/` is the whole generator. It needs nothing outside the folder, and runs in a browser or in Node.

```js
import { generateEncounter } from './encounters/encounter.js';

const fight = generateEncounter({ levels: [5, 5, 4, 6], danger: 'high', theme: 'winter', mix: 'leader' });
```

Rapid One-Shot Maker is where this started. It keeps a copy of `public/encounters/` for its enemies and balancing: run `npm run update-encounters` there after changing anything here.

## Hosting

Live at **https://rapid-encounter-maker.lexington-smithe.workers.dev**, on Cloudflare Workers, as `wrangler.jsonc` says. Only `public/` is uploaded, and changes only go live when deployed. From this folder:

```powershell
npx wrangler@4.40.0 deploy
```

That version of wrangler works with Node 20. The newest needs Node 22. If it isn't signed in to Cloudflare, it opens the browser to ask. Add `--dry-run` to check everything without deploying.

Security headers are set in `public/_headers`. The JSON API is not part of the hosted site.

## Local JSON API

| Endpoint | Returns |
| --- | --- |
| `GET` or `POST /api/v1/encounters` | One fight, with stat blocks |
| `GET /api/v1/options` | Every option and its allowed values, with every enemy |
| `GET /api/v1/openapi.json` | OpenAPI 3 description |

For example, `/api/v1/encounters?levels=5,5,4,6&danger=high&theme=winter`, or `/api/v1/encounters?level=3&enemies=goblin:4,ogre:1` to rate a fight of your own. Anything left out is rolled, and unknown values return a 400 error.

## Licences

Stat blocks are from the System Reference Document 5.1, and the XP budgets from 5.2.1, by Wizards of the Coast LLC. Both are under CC BY 4.0. The font is Handjet, under the SIL Open Font License in `public/kit/fonts/`.
