# Rapid Encounter Maker

Makes one balanced fight for D&D, for a party of any size from level 1 to 20. Say how hard it should be, keep the parts you like, and add or remove enemies while it tells you what that does. It looks and works like Rapid Character Maker.

## Run it locally

Needs Node 20.12 or later and has no dependencies.

```
npm start     # http://localhost:4177 (set PORT or HOST to change)
npm test
```

## The site

- **Generate** makes a new fight for the same party. Anything locked is kept.
- **Level**, **Players** and **Danger** change the fight on the spot.
- **Every choice** has a list to pick from, which locks it, **New** to roll it again, and **Lock** to keep it.
- **Enemies**: use − and + to change how many there are, or add any of the others. The rating follows, and says what it would take to make the fight easier or harder. Changing them by hand locks them. **New enemies** goes back to rolling.
- **Dice**: click anything with a dotted underline to roll it.
- **Print** opens a page for laying out the print, and **Download**, **PDF** goes the same way.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P` or `M`), `P` lay out a print, `M` dark or light mode.

Links and saved fights store a seed and your changes, so changing the library can change what an old link shows. Enemies that are locked don't change.

## How it is balanced

- **The size of a fight** is the XP of everybody in it, against the budget for each character in the System Reference Document 5.2.1. **Easy**, **Medium** and **Hard** are its low, moderate and high. **Deadly** is a house rule: up to 1.3 times a hard fight.
- **Most enemies** are 2 for each player, or 3 for a party of one. Nothing is included that is too weak to matter.
- **No single enemy** has a challenge rating above the party's level up to level 4, 2 above up to level 10, and 3 above from there. This is a house rule as well, so that nobody drops before their first turn.
- **What isn't counted**: how the fight starts, the place, twists and hazards. Those that favour one side say so. Magic items, tired parties and very good tactics aren't counted either.
- If a group of enemies can't make the fight that was asked for, the sheet says so and gives the nearest.

The numbers are checked by tests. They haven't been playtested.

## Use it in another project

`public/encounters/` is the whole generator. It needs nothing outside the folder, and runs in a browser or in Node.

```js
import { generateEncounter } from './encounters/encounter.js';

const fight = generateEncounter({ level: 5, partySize: 4, danger: 'high', faction: 'goblins' });
```

Rapid One-Shot Maker is where this started. It keeps a copy of `public/encounters/` for its enemies and balancing: run `npm run update-encounters` there after changing anything here.

## Hosting

Live at **https://rapid-encounter-maker.lexington-smithe.workers.dev**, on Cloudflare Workers, as `wrangler.jsonc` says. Only `public/` is uploaded, and changes only go live when deployed. From this folder, using Rewind TV's copy of wrangler:

```powershell
& "..\Splunk\web\node_modules\.bin\wrangler.cmd" deploy
```

Security headers are set in `public/_headers`. The JSON API is not part of the hosted site.

## Local JSON API

| Endpoint | Returns |
| --- | --- |
| `GET` or `POST /api/v1/encounters` | One fight, with stat blocks |
| `GET /api/v1/options` | Every option and its allowed values, with every enemy |
| `GET /api/v1/openapi.json` | OpenAPI 3 description |

For example, `/api/v1/encounters?level=5&partySize=4&danger=high&place=rooftops`, or `/api/v1/encounters?level=3&enemies=goblin:4,ogre:1` to rate a fight of your own. Anything left out is rolled, and unknown values return a 400 error.

## Licences

Stat blocks are from the System Reference Document 5.1, and the XP budgets from 5.2.1, by Wizards of the Coast LLC. Both are under CC BY 4.0. The font is Handjet, under the SIL Open Font License in `public/kit/fonts/`.
