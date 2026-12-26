# Items

Everything money can buy, and most magic items, with what they usually cost. It is in `public/kit/items/`, for any tool to use. [The shop maker](shop.md) sells it.

```js
import { coins, find, fullPrice, magic, mundane, priceRange, trade } from '../kit/items/items.js';

coins(find('Rations').price);              // "5 sp"
fullPrice(find('Weapon, +1'), 'Dagger');   // 1002
```

| File | What is in it |
| --- | --- |
| `items.js` | The one to import. It puts the prices with the magic items. |
| `mundane.js` | Weapons, armour, gear, packs, tools, mounts and vehicles. Written by `npm run items`. |
| `magic.js` | The magic items in the open rules, with their full text. Written by `npm run items`. |
| `beyond.js` | Magic items that have a price but aren't in the open rules, summarised in original wording. |
| `prices.js` | What magic items cost, and why some have no price. Change a price here. |
| `trade.js` | Food, lodging, services and trade goods. |

`npm run items` needs the internet. It corrects a few mistakes in its source, which are listed at the top of `scripts/fetch-items.js`.

## Fields

Prices are numbers of gold pieces, so 5 cp is 0.05. `coins()` writes them out. `gold()` reads them back from what somebody typed, or gives null. Weights are in pounds.

- **Mundane:** `price` is `null` for the few things that only come in a pack. `count` is how many you get for the price, such as 20 arrows. `weapon` has the same fields as the character maker's `equipment.js`, and so does `armour`, except that `maxDexterity` is left out where there is no limit. Some have `holds`, `speed`, `carries` or `contents`.
- **Magic:** `rarity`, `attunement` (`true`, or who can), `text`, `family` for one of several varieties, and `list`, which is one of the five in `prices.js`. `summary` marks the ones from `beyond.js`.
- **Magic, by the piece:** `per` is what the price is for. Where pieces differ, such as the beads of a necklace, `prices` has each one and `price` is `null`. `priceRange()` gives the least and the most.
- **Magic weapons and armour:** `plusBase` means that the weapon or armour it is made from costs extra, as the price list says. `fullPrice()` adds it. `base` is what it is made from, if there is only one answer, and `madeFrom` is how the rules put it.

## Where the prices are from

Mundane prices are the ones in the rules. Magic items use [Sane Magical Prices](https://forums.giantitp.com/showthread.php?424243-Sane-Magic-Item-Prices), by Saidoro. They compare items with each other by how useful they are, and are not official. The list suggests changing all the prices in one of its five groups to make that kind of item easier or harder to get.

It leaves some items out on purpose, such as anything that grants wishes. Those have a `price` of `null` and the reason in `note`. Where the list and the rules disagree on a rarity, such as a Potion of Superior Healing, the rules are used.

The character maker, the NPC maker and the one-shot maker still have their own short lists of gear and treasure. Changing those would change what old links make.

## Licences

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. It has been put into British spelling.

A tool that shows any of this needs that credit at its foot and in its downloads. Do not paste in text from the Dungeon Master's Guide or other books.
