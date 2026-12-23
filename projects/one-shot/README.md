# Rapid One-Shot Maker

Rolls five-room D&D one-shots: entrance and guardian, puzzle or roleplay, trick or setback, climax, and reward or twist. Keep the parts you like and reroll the rest. It looks and works like Rapid Character Maker.

The generator is in `public/generator/`. The site runs it in the browser, so it needs no build step and no server, and the JSON API runs the same code.

## Run it locally

Needs Node 22 or later and has no dependencies.

```
npm start     # http://localhost:4173 (set PORT or HOST to change)
npm test
```

## The site

- **Roll** makes a new one. Anything picked under Choices, or locked, is kept.
- **Lock** keeps the goal, setting, enemies, time, hazard, or type of room 2 or 5 when you roll again.
- **Level up** goes to the next preset (1, 3, 5, 10, 15) and keeps the story. You can also change the number in the circle.
- **Rooms**: use the dropdown to swap in a particular entry, or the button beside it to roll another.
- **People**: each has a button to roll somebody new.
- **Title**: click it to type your own.
- **Scripts**: the intro and outro, with their wording open to edit. Your wording stays in this browser.
- Shortcuts: `R` roll, `L` level up, `S` save, `C` copy link, `D` download (then `J`, `P` or `M`), `P` print, `M` dark or light mode.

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
| `GET /api/v1/options` | Every option and its allowed values |
| `GET /api/v1/scripts` | The intro and outro templates |
| `GET /api/v1/openapi.json` | OpenAPI 3 description |

For example, `/api/v1/encounters?level=5&partySize=4&danger=high&setting=lava-caves`. Leave an option out, blank or `random` and it is rolled. Unknown values return a 400 error.

- `rerolls=guardian:1,reward:2` rolls single parts again and leaves the rest alone.
- `guardianPick`, `challengePick`, `setbackPick`, `climaxPick` and `rewardPick` swap in one entry. Each room lists its own under `choice`.
- `introTemplate` and `outroTemplate` replace the scripts.

## How threat scales

`level` sets the XP budget, DCs, damage and gold. `danger` sets how much of it is used. `threat` decides where it goes:

| Threat | Enemy budget | Instead |
| --- | --- | --- |
| `enemies` | 100% | |
| `balanced` | 85% | Hazard every other round in the climax |
| `damage` | 70% | Enemy hits do extra damage |
| `environment` | 70% | Stronger hazard, every round in the climax |
| `risk` | 70% | Five-round countdown |

XP budgets follow the 2024 rules. Deadly (1.3 times the high budget), hazard damage, DCs, gold and the threat split are house numbers, in `levels.js` and `threats.js` in `public/generator/library/`, and in `public/generator/encounter.js`.

## Changing the content

Everything is in `public/generator/library/`. Add an entry and reload, and it appears on the site. Restart the server for the API. For a new level preset, add it to `levels.js` and give every faction a member for that tier. Enemies marked `"srd": false` have CRs entered from memory, so check them against the book.

## Making another app like this

Copy `public/kit/` into it. Nothing in there is about one-shots.

- `kit.css`: the look. Black and white, Handjet, framed windows, command bar, locks, tabs, dark mode and print.
- `kit.js`: the behaviour. Status line, shortcuts, download menu, mode button, tabs, lock rows, typed title and saved list.
- `theme.js`: load in the head, so dark mode doesn't flash white.

Start from this app's `index.html`, keep the ids, and put anything particular to the new app in its own `style.css` and `app.js`.

Handjet is used under the SIL Open Font License (`public/kit/fonts/handjet-LICENSE.txt`). The SRD credit at the foot of the site has to stay there.
