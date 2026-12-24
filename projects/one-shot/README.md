# Rapid One-Shot Maker

Generates five-room D&D one-shots: entrance and guardian, puzzle or roleplay, trick or setback, climax, and reward or twist. Keep the parts you like and change the rest. It looks and works like Rapid Character Maker.

The generator is in `public/generator/`. The site runs it in the browser, so it needs no build step and no server, and the JSON API runs the same code.

## Run it locally

Needs Node 22 or later and has no dependencies.

```
npm start     # http://localhost:4173 (set PORT or HOST to change)
npm test
```

## The site

- **Generate** makes a new one. Anything picked under Choices, or locked, is kept.
- **Lock** keeps the goal, setting or enemies when you generate again. The time of day has its own lock in room 1, and the hazard in room 3. The type of room 2 or 5 can be fixed under Choices.
- **Level**: change the number in the circle (1, 3, 5, 10 or 15). The story stays the same.
- **Tabs**: one for each room, with everything needed to run it: what to read out, what happens, then the enemies and people. The intro script is on the first and the outro on the last, each with its wording open to edit. Your wording stays in this browser.
- **Map**: a battle map on a grid of 5 ft squares. Set its width, height, indoors or outdoors, natural or construct, and number of rooms. Dungeons and caves also have sliders for how far the hatching and shadow reach. Change it by hand by dragging walls and numbers, clicking lines and squares, or with the Stairs and Slope tools. **New map** rolls another with the same choices, **Save map file** keeps the finished map to open again later, and **Download picture** saves it as an SVG. For now it doesn't follow the rest of the one-shot.
- **Swap a room**: use the dropdown to choose a particular entry, or the button beside it to roll another. Each person has a button to roll somebody new.
- **Title**: click it to type your own.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P` or `M`), `P` print, `M` dark or light mode.

Links and saved one-shots store a seed and your choices, so changing the library can change what an old link shows.

## Host it on Cloudflare Pages

- Build command: none
- Build output directory: `public`

Security headers are set in `public/_headers`. The JSON API is not part of the hosted site.

## Local JSON API

`npm start` also serves the generator as an API.

| Endpoint | Returns |
| --- | --- |
| `GET` or `POST /api/v1/oneshots` | A full one-shot |
| `GET` or `POST /api/v1/encounters` | One fight, from party level, size, danger and setting |
| `GET` or `POST /api/v1/npcs` | One person, by role, ancestry, setting, mood and faction |
| `GET` or `POST /api/v1/maps` | One battle map, as rows of squares with a legend, its rooms and the way in |
| `GET` or `POST /api/v1/maps/svg` | The same map as an SVG picture |
| `GET /api/v1/options` | Every option and its allowed values |
| `GET /api/v1/scripts` | The intro and outro templates |
| `GET /api/v1/openapi.json` | OpenAPI 3 description |

For example, `/api/v1/encounters?level=5&partySize=4&danger=high&setting=lava-caves`. Leave an option out, blank or `random` and it is rolled. Unknown values return a 400 error.

- `rerolls=guardian:1,reward:2` rolls single parts again and leaves the rest alone.
- `guardianPick`, `challengePick`, `setbackPick`, `climaxPick` and `rewardPick` swap in one entry. Each room lists its own under `choice`.
- `introTemplate` and `outroTemplate` replace the scripts.

### Maps

For example, `/api/v1/maps?width=40&height=25&environment=indoors&origin=construct&rooms=6`. The README of Rapid Map Maker explains the options, what comes back, the steps in `edits` and map files.

## The map maker

`public/maps/` is a copy of the map maker from the Rapid Map Maker project. **Don't change it here**: change it there, then run `npm run update-maps`, which finds that project if it is in the folder beside this one.

## How threat scales

`level` and `danger` set the size of the fights, the DCs and the damage. `level` sets the gold. `threat` decides where the danger comes from:

| Threat | Enemy strength | Instead |
| --- | --- | --- |
| `enemies` | 100% | |
| `balanced` | 85% | The climax room hurts one character every other round |
| `damage` | 70% | Enemy hits do extra damage |
| `environment` | 70% | Stronger hazard in room 3, and the climax room hurts two characters every round |
| `risk` | 70% | Five-round countdown |

Fights are sized with the 2024 encounter budgets, which are never shown. Deadly (1.3 times the high budget), hazard damage, DCs, gold and the threat split are house numbers, in `levels.js` and `threats.js` in `public/generator/library/`, and in `public/generator/encounter.js`.

## Changing the content

Everything is in `public/generator/library/`. Add an entry and reload, and it appears on the site. Restart the server for the API. For a new level preset, add it to `levels.js` and give every faction a member for that tier. Enemies marked `"srd": false` have CRs entered from memory, so check them against the book.

## Making another app like this

Copy `public/kit/` into it. Nothing in there is about one-shots.

- `kit.css`: the look. Black and white, Handjet, framed windows, command bar, locks, tabs, dark mode and print.
- `kit.js`: the behaviour. Status line, shortcuts, download menu, mode button, tabs, lock rows, typed title and saved list.
- `theme.js`: load in the head, so dark mode doesn't flash white.

Start from this app's `index.html`, keep the ids, and put anything particular to the new app in its own `style.css` and `app.js`.

Handjet is used under the SIL Open Font License (`public/kit/fonts/handjet-LICENSE.txt`). The SRD credit at the foot of the site has to stay there.
