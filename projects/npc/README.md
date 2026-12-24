# Rapid NPC Maker

Generates people for D&D: who they are, how to play them, what they want and what they hide. Keep the lines you like, roll the others again, or write your own. It looks and works like Rapid Character Maker.

## Run it locally

Needs Node 20.12 or later and has no dependencies.

```
npm start     # http://localhost:4175 (set PORT or HOST to change)
npm test
```

## The site

- **Generate** makes somebody new. Anything locked is kept. **Unlock all** lets everything go.
- **Every line** has **New**, to roll it again, and **Lock**, to keep it for the next person. In the windows, click the text to write your own, which locks it. Clear it to go back to what was rolled.
- **Weapons and armour** come from the profession. Most people are commoners with fists, a dagger, a club or a quarterstaff, and no armour, but one in five has something better. The AC and attacks in the stat block follow what they have, and so does anything you type, such as "a trident".
- **Magic**: about one person in five knows a spell or two. It isn't in the first impression, and the stat block has what each one does.
- **New motive** rolls the want, the secret and the fear together, as they are one story.
- **Dice**: click anything with a dotted underline to roll it.
- **Notes** are kept in this browser for each person.
- **Print** opens a page for laying out the print. Tick the boxes to include, drag them around or on to a new page, and drag a corner to resize them. Lines show when an edge is level with another box. **Borders** changes the lines around the boxes. **Download**, **PDF** goes the same way. **Image (PNG)** saves everything in the starting layout as one picture, with its pages side by side. The layout is used for everybody until the browser tab is closed.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P`, `I` or `M`), `P` lay out a print, `M` dark or light mode. On the print page, `P` prints, `R` resets the layout and `B` goes back.

Links and saved people store a seed and your changes, so changing the library can change who an old link shows. Locked lines don't change.

## Use it in another project

`public/npcs/` is the whole generator, and other projects keep a copy of it. It needs nothing outside the folder, and runs in a browser or in Node. **Change it here, then update the copies**: Rapid One-Shot Maker has `npm run update-npcs` for that.

```js
import { generateNpc } from './npcs/npc.js';

const guide = generateNpc({ occupation: 'mountain guide', origin: 'swamp', want: 'to find {{their}} brother', secret: 'the brother does not want to be found' });
```

- **Leave out what you don't need.** The result has everything, and nothing in it depends on being shown.
- **Give what your story decides.** Any text can be passed in and is used as it is, in place of what would be rolled. `{{they}}`, `{{them}}`, `{{their}}`, `{{are}}`, `{{have}}` and `{{s}}` (for "know{{s}}") follow the pronouns. Give the want, the secret and the fear together, or the ones that are rolled may tell a different story.
- **Add what they are to the story**, such as a role, afterwards. This only makes people, and knows nothing about villains, quest givers or shops. Change or add any field of the result.
- **For several people in one story**, use the same `seed` with a `slot` for each, and `cast: { index, size }` so that nobody shares a name, a look, a voice or a habit. `moods` limits the mood to a list of ids, and `turn` rolls everything again. These four aren't in the API.

`statblock` is only the name of a stat block. The blocks are in `public/statblocks.js`, outside the folder. `blockFor` in `public/equip.js` gives the whole one, with their own gear, and the API uses that.

## Hosting

Live at **https://rapid-npc-maker.lexington-smithe.workers.dev**, on Cloudflare Workers, as `wrangler.jsonc` says. Only `public/` is uploaded, and changes only go live when deployed. From this folder:

```powershell
npx wrangler@4.40.0 deploy
```

That version of wrangler works with Node 20. The newest needs Node 22. If it isn't signed in to Cloudflare, it opens the browser to ask. Add `--dry-run` to check everything without deploying.

Security headers are set in `public/_headers`. The JSON API is not part of the hosted site.

## Local JSON API

| Endpoint | Returns |
| --- | --- |
| `GET` or `POST /api/v1/npcs` | One person, with a stat block |
| `GET /api/v1/options` | Every option and its allowed values |
| `GET /api/v1/openapi.json` | OpenAPI 3 description |

For example, `/api/v1/npcs?mood=smug&ancestry=gnome&origin=harbour-ship`. Anything left out is rolled, and unknown values return a 400 error.

| Option | What it is |
| --- | --- |
| `ancestry`, `pronouns`, `age`, `origin`, `trade`, `mood`, `disposition`, `power` | Chosen from a list |
| `name`, `occupation`, `doing`, `greeting`, `height`, `build`, `years`, `face`, `eyes`, `hair`, `clothes`, `grooming`, `smell`, `look`, `weapons`, `armour`, `magic`, `languages`, `voice`, `habit`, `trait`, `flaw`, `past`, `bond`, `want`, `secret`, `fear`, `reason`, `carries` | Your own text, up to 200 characters (64 for a name) |
| `seed` | The same seed and options always give the same person |
| `rerolls` | `name:1,drive:2` rolls those parts again. `drive` is the want, the secret and the fear |

The result also has `short` (what to call them), `impression` (ready to read out) and `statblock`.

## Changing the content

Everything is in `public/npcs/library/`. Add an entry and reload. Restart the server for the API.

- `people.js`: pronouns, ages, origins, moods and dispositions (how willing they are to help). What somebody is to the party is left to the DM.
- `names.js`: names for each ancestry. No name can be in two lists.
- `trades.js`: kinds of work. Each decides what somebody is busy with and carries.
- `drives.js`: a want, a secret and a fear that make one story. They shouldn't assume a side, or a job for the party.
- `looks.js`: height, build, years, face, eyes, hair, clothes, cleanliness, smell and what stands out. Heights and lifespans are set for each ancestry, and some clothes and smells for each trade.
- `gear.js`: weapons, armour, magic and languages. A new spell also needs its effect in `public/spells.js`. `fighters` lists the professions that get more than simple gear, with their three stat blocks. Use the rules' names for weapons and armour, as `public/equip.js` looks for them to work out the AC and attacks.
- `details.js`: what anybody might be doing, why they are here, voices, habits and the rest. `ages` limits an entry to those ages.

Write `{{they}}`, `{{their}}` and so on for whoever it is about. For a new stat block, add it to `gear.js` and run `npm run statblocks`. It fetches them from dnd5eapi.co (it needs the internet).

`public/kit/` is shared with the other Rapid makers. For a new window on the sheet, add it to `public/layout.js` too, so that it can be printed. Handjet is used under the SIL Open Font License (`public/kit/fonts/handjet-LICENSE.txt`). The SRD credit at the foot of the site, and in the downloads, has to stay there.
