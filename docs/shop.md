# The shop maker

Generates shops for D&D: what is for sale, what it costs, who is behind the counter and what is going on there. The items and their prices are from [the item library](items.md), and the shopkeeper is from [the NPC maker](npc.md).

## The site

- **Generate** makes a new shop. Anything locked is kept. **Unlock all** lets everything go.
- **Sells, Where, Prices and Magic** are chosen from lists. A bigger place has more on the shelves, dearer magic and more money to buy things from the party.
- **Stock**: click a name for its numbers and rules. **New** swaps one thing for another, **Lock** keeps it for the next shop, and **New stock** changes all of it.
- **Prices and counts**: click one to type your own, such as "12 gp 5 sp" or "0" for sold out. That locks the item, and a typed price stays the same whatever **Prices** says. Clear it to go back to what was rolled.
- **Add** puts any item in the library on the shelf, locked. For a magic weapon, say which: "Weapon, +1 (Dagger)". Leave that out and one is chosen. If it has no usual price, it asks for one.
- **Write your own** adds anything else, with a name and a price. You can also say how many there are, what it is and where it goes: the stock, the magic items or part of a tavern's menu. A price can be for something, such as "2 cp per bowl". Click any of it to change it. It stays until you **Remove** it or **Unlock all**, up to 30 for each shop.
- **Taverns** have a menu as well: drink, food, rooms, stables and services. **Standing**, from rough to grand, decides what is on it. **New** and **Lock** work as they do for stock, and each part has a button to roll all of it. Click a name with a **+** for what it does in the rules, which only the DM sees. On the print page the menu is a box of its own, without those, so it can be handed to the players.
- **Shopkeeper**: **New** finds somebody else, and **Lock** gives them the next shop too. **Open in the NPC maker** shows the same person with everything else about them.
- **Every other line** has **New** and **Lock**. Click the text to write your own, which locks it. Clear it to go back to what was rolled.
- **Notes** are kept in this browser for each shop.
- **Print** and **Download** work as they do for an NPC. The rules for each magic item are a box of their own, which can be left out.
- Shortcuts: `G` generate, `S` save, `C` copy link, `D` download (then `J`, `P`, `I` or `M`), `P` lay out a print, `M` dark or light mode. On the print page, `P` prints, `R` resets the layout and `B` goes back.

Links store a seed and your changes, so changing the library, the items or the NPC maker can change what an old link shows. Saved shops are also kept as they were, until you change something about them. Rules are looked up by name when a shop is shown.

## What is on the shelves

- Each kind of shop always has a few things, and the rest is chosen from its list.
- Fair prices are the usual ones. The others are rounded, and the item says what it usually costs.
- How many there are depends on the price. Food, rooms and services aren't counted.
- The names, prices and effects on a tavern's menu are this site's own. The prices are set around what the rules charge for ale, wine, meals and rooms.
- Magic items are never legendary, never without a price, and never on the "gamechanging" list unless they are armour. A village stops at uncommon and 600 gp, a town at rare and 6,000 gp, and a city at very rare and 40,000 gp. Those limits are this site's own, not from the rules. Anything can still be added by hand.

## What can be in a link

| Option | What it is |
| --- | --- |
| `type`, `size`, `standing`, `prices`, `magic` | Chosen from a list. Only a tavern (`inn`) has a `standing` |
| `name`, `front`, `inside`, `buys`, `purse`, `haggle`, `rule`, `guard`, `customer`, `special`, `trouble`, `talk` | Your own text, up to 300 characters (64 for a name) |
| `keeper` | The shopkeeper's own seed |
| `keep`, `out` | Up to 60 items that are locked, or were swapped: `torch.12,weapon-1~dagger.1` is 12 torches and one +1 dagger. `torch.12@5` makes them 5 cp each |
| `own` | Up to 30 things of your own, as JSON: `[{"name": "Rat on a stick", "price": 0.02, "per": "stick", "count": 3, "text": "Fresh.", "part": "food"}]`. Only the name and the price, in gold, are needed. `part` is `stock`, `treasure` or a part of the menu |
| `seed` | The same seed and options always give the same shop |
| `rerolls` | `name:1,stock:2` rolls those parts again. `treasure` is the magic items, and `drink`, `food`, `rooms`, `stables` and `services` are the menu |

## Changing the content

Everything is in `public/shop/shops/library/`. Add an entry and reload.

- `types.js`: the kinds of shop. The top of the file says what each part is for. The names of items have to match the library, which the tests check.
- `menu.js`: what taverns sell, with the standings that have it. A name can't be the same as anything in the item library.
- `details.js`: how big a place is, how dear its prices are, and the lines that suit any shop. Write `{{they}}`, `{{their}}` and so on for the shopkeeper, and `{{last}}` for their last name.
