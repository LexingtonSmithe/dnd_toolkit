# Rapid Character Maker

Rolls random D&D characters using the Player's Handbook options, plus the artificer, a homebrew chef, 21 optional exotic races, 5 exotic subraces and the subclasses from Xanathar's Guide to Everything, Tasha's Cauldron of Everything and the Sword Coast Adventurer's Guide. Keep the parts you like, reroll the rest, then level them up as far as 20.

Ability scores can be arranged to suit the class, or rolled in order if you want a dragonborn rogue with no dexterity and high wisdom. Probably just use it as inspiration...

## The site

Everything the site needs is in `public/`. It is plain HTML, CSS and JavaScript, and characters are generated in the browser, so there is no build step and no server.

- **Roll a character** makes a new one. Anything picked under Choices is respected; the rest is random.
- **Allow exotic races**, under Choices, adds races from outside the Player's Handbook, and subraces such as Sea Elf and Duergar, to the lists and to random rolls. It is off to begin with.
- **Lock** beside the race, class, subclass, background or alignment keeps it the same when you roll again. It is the same as picking it under Choices.
- **Features with a choice**, such as a fighting style or favoured enemy, have one picked at random. Use the dropdown under the feature to change it. Rolling a new character picks again. A fighting style also decides which weapons, armour and shield the character starts with.
- **Level up** takes the character up a level and makes every choice that comes with it: ability scores or a feat, subclass, spells, expertise and so on. Use the dropdowns on the Features tab to change any of them, or the browser's Back button to undo it. You can also type a level, higher or lower, over the one beside the character's name. Rolling a new character starts again at level 1.
- **Rolled ability scores** are left blank until you roll them in the dice tray: 4d6, dropping the lowest. Take them in order, or choose where each one goes, with a suggestion to suit the class.
- **About** describes the character's race, class, background and alignment, with a glossary of rules terms below. The terms are in `public/glossary.js`.
- **Name**: click it to type your own. **New name** picks another to suit the race and leaves everything else alone. Clear the name to go back to the one that came with the character. Rolling a new character picks a new name.
- **Money**, on the Equipment tab, can be typed over as it is earned and spent. It is kept in the link, so save the character again after changing it. Rolling a new character starts with new money.
- **Print** first says if anything is unfinished, such as spells still to choose or prepare, then opens a page for laying out the print. Tick the boxes to include, drag them around or on to a new page, and drag a corner to resize them. Lines show when an edge is level with another box. **Borders** changes the lines around the boxes. Making Weapons or Spells taller adds blank rows to write in. **Download**, **PDF** goes the same way. **Image (PNG)** saves every box in the starting layout as one picture, with its pages side by side. The layout is remembered until the browser tab is closed.
- **Copy link** shares the exact character on screen.
- **Save** keeps a link to the character in your browser.

Links and saved characters store a seed and your choices, not the finished sheet. Changing the generator or its data can change what an old link shows. Seeds of 10 hexadecimal characters were made before the subclasses from other books were added, so they never get one of those at random.

## Run it locally

Needs Node.js 20 or later.

```
npm install
npm start
```

Then open http://localhost:8080. Set `PORT` to use another port. `npm test` runs the tests.

## Host it on Cloudflare Pages

- Build command: none
- Build output directory: `public`

Security headers are set in `public/_headers`. The JSON API below is not part of the hosted site.

## Local JSON API

`npm start` also serves the generator as an API.

| Endpoint | Returns |
| --- | --- |
| `/api/health` | Server health |
| `/api/options` | Every race (each with a `type` of `standard` or `exotic`, and any `exotic_subraces`), class, background, alignment, score method and spell choice |
| `/api/generateCharacter` | A full character with descriptions and stats |
| `/api/generateCharacterLite` | No stats, for using your own system |
| `/api/generateSpellList` | Random spells for a class at any level |
| `/api/rollStats` | Just ability scores and skills |

Both character endpoints accept these optional parameters. Unknown values return a 400 error.

| Parameter | Values |
| --- | --- |
| `race`, `subrace`, `class`, `subclass`, `background`, `alignment` | A name from `/api/options` |
| `name` | Up to 64 characters. Left out, one is picked to suit the race |
| `level` | 1 (default) to 20. The same seed at a higher level is the same character, with more added |
| `stat_generation` | `standard_array` (default), `roll_for_class` or `roll_in_order` |
| `spells` | How spells are picked: `random` (default), `optimal` for a damage cantrip and the class's best spells first, or `none` to leave them for the player |
| `known`, `prepared` | The player's own spells, as names separated by commas, or `none`. Each replaces what `spells` would pick. Leave out free spells, and for an Artificer, Cleric or Druid only put cantrips in `known` |
| `no_evil` | `true` (default) or `false` |
| `exotic` | `true` or `false` (default). Whether a random race can be an exotic one. Naming one as `race` or `subrace` works either way |
| `scores` | Six numbers from 3 to 18, Strength first, such as `15,12,9,14,10,13`. Needs a rolled `stat_generation`. Left out, the API rolls them |
| `money` | Four whole numbers from 0 to 999999: platinum, gold, silver and copper, such as `0,85,3,4`. Left out, a starting amount is picked |
| `seed` | Up to 64 characters. The same seed and choices give the same character |
| `fighting_style`, `favoured_enemy`, `expertise_1`, `improvement_4` and so on | An option for a feature that asks for a choice. Each such feature in the result has a `choices` list with the parameter's `name` and its `options` |

### Levelling up

- Hit points go up by the average of the hit die, rounded up, plus the Constitution modifier.
- An improvement raises the class's most important ability until it reaches 20, then the next. If one point is enough to raise its modifier, the other point goes to another ability, ideally one whose modifier it also raises.
- About a third of improvements are a feat instead, and all of them once the most important ability is 20. Random feats are ones that suit the character. Any they qualify for can be chosen.
- Multiclassing isn't covered.

Later features are in `public/generator/library/advancement.js`, feats in `feats.js` and the lists some features choose from in `options.js`.

### Names

The sheet shows race and subrace as one name, such as Wood Elf, and uses each class's own word for its subclasses, such as Domain or Circle of the. Both are worked out in `public/generator/library/titles.js`. Links and the API keep the separate names from `/api/options`.

### Subclasses from other books

These are in `public/generator/library/expansions/`, by class. `index.js` there explains what each part of an entry does. They are short summaries, so check the book for the full rules. Only the subclasses are included, not the feats, backgrounds or optional class features. Two things are left to add by hand: the languages some of them teach, and an Arcana cleric's Arcane Mastery spells.

The barbarian's is called Path Of Wild Magic, because subclass names have to be different and the sorcerer has Wild Magic.

### Exotic races

These are in `public/generator/library/exotic.js`, with a `type` of `exotic`. The Player's Handbook races are in `races.js`, with a `type` of `standard`. Like the subclasses, they are short summaries in original wording, so check the book for the full rules.

- Races that have been printed more than once use the earlier version, with set ability score increases.
- Fairies, harengons and owlin can put their increases anywhere, so they get +2 in the class's most important ability and +1 in the next.
- Sea Elf, Eladrin and Shadar-Kai are subraces of Elf, Duergar of Dwarf and Deep Gnome of Gnome. They are only offered with the exotic races.
- Tortles can't use armour, so they start without any.
- Flying, swimming and climbing speeds are described in the racial traits. The speed on the sheet is for walking.

### Chef

A chef's recipes are 1st-level spells, in `public/generator/library/recipes.js`. They are kept apart from `spells.js` so that no other class can learn them. The number known is on the class table, and each spell slot is one recipe to make during a long rest. Recipes have no school, so theirs is `Recipe`, and their source is `D&D Wiki`.

### Spell lists

For example, `/api/generateSpellList?class=Wizard&level=5&modifier=4`. Missing or unknown values return a 400 error, as does a class that doesn't cast spells.

| Parameter | Values |
| --- | --- |
| `class` | A spellcasting class from `/api/options` |
| `subclass` | Optional. One of the class's subclasses from `/api/options`. Most of those for spellcasters add spells. Needs a level high enough to have chosen it |
| `level` | 1 to 20 |
| `modifier` | The class's spellcasting ability modifier, -5 to 10 |
| `seed` | Optional. The same seed and values give the same list |

The result has the spell `slots` and a list of `spells`: the ones a Bard, Ranger, Sorcerer or Warlock knows, a Wizard's spellbook, or every spell another class can prepare. Known cantrips are included. Each spell has these flags:

- `known`: the character knows it. False only for spells still on offer to a character with some left to choose.
- `prepared`: ready to cast. Always true for known cantrips and for classes that know their spells; otherwise chosen at random.
- `ritual_casting`: can be cast as a ritual now. Wizards can do this with any ritual in their book, so other spells are prepared first. Other classes with Ritual Casting need the spell prepared or known.
- `once_a_day`: a Warlock's 6th to 9th-level spell, cast without a slot.
- `from_subclass`: added by the subclass. A Cleric's domain spells are always prepared and don't count towards the usual number. A Warlock's patron spells are extra ones to learn from, so only those learned are listed.
- `granted_by`: where a spell that comes free of the usual number is from, such as `Cleric (Light)`. Otherwise null.

Descriptions suit the character's level: cantrips have the right number of dice, and what a higher slot does is only mentioned if they have one.

The `Spell List` in `/api/generateCharacter` has the same spells and flags, plus any cantrip from the character's race.

The `optimal` picks are in `public/generator/library/corespells.js`.

## Shortcuts and font

On the site, press `R` to roll, `L` to level up, `S` to save, `C` to copy the link, `D` to download the character (then `J` for JSON, `P` for PDF, `I` for a PNG or `M` for Markdown), `P` to lay out a print and `M` to switch between dark and light mode. On the print page, press `P` to print, `R` to reset the layout or `B` to go back.

The typeface is Handjet, used under the SIL Open Font License (`public/fonts/handjet-LICENSE.txt`).

## Credits

The Chef's rules follow the [Chef (5e Class)](https://www.dandwiki.com/wiki/Chef_(5e_Class)) page by the contributors to D&D Wiki, available under the GNU Free Documentation License 1.3. The wording here is original. This credit is also at the foot of the site.

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

The SRD text has been shortened and put into British spelling. The SRD covers most race and class features, the spells, and the Acolyte background. Other descriptions are original. Do not paste in text from the Player's Handbook or other books: most of it is not in the SRD. The credit above also appears at the foot of the site and has to stay there.

Race and class features in `races.js`, `classes.js` and similar are written for level 1, so leave out what changes at later levels. If a feature grows, add how to `grown` in `advancement.js`.

In a description, `\n` starts a new paragraph, and a line starting with `* ` is an item in a list. Introduce a list with a line ending in a colon.
