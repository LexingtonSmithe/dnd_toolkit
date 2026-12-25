# The map maker

Draws battle maps on a grid of 5 ft squares: rooms, walls, doors, windows, stairs, traps, furniture and open ground, in black line art that prints well. It can start you off with a dungeon, cave, town or forest.

## The site

- **Toolbox**: choose a tool, then click or drag on the map. The line under the map says what each one does. Most tools take away what they put down, and Undo or Ctrl+Z goes back, even past **Generate** and **Blank map**. Redo or Ctrl+Y goes forward again.
- **Generate** makes a dungeon, cave, town or forest. New maps match the shape of your window, until you choose a size under **Map size**.
- **Move** drags rooms, objects, labels and markers. A selected room or object has squares to resize it by. Passages and doors follow a room while it is still in line with them.
- **Markers** has the entrance, exits, arrows and numbers. There is one entrance and as many exits as you like, on outside walls. An arrow can go anywhere, and points the way it is dragged. Numbers go on any square, for rooms, clues or points of interest, with as many to a room as you want. Each is one more than the last, and taking one away moves the later ones down. A new map has one in each room to start with, and a room drawn by hand has none. Players don't see numbers, or anything in places hidden by a secret door.
- **Zoom** with the slider above the map, the mouse wheel or a pinch. To move around, drag with the middle mouse button or two fingers, or with the left button or one finger when no tool is chosen. **Whole map** goes back to all of it.
- **Save** keeps the map in this browser, in the list that **Open** shows. The map on the page is always kept too, so closing the page loses nothing but the undo history.
- **Download** gives a map file, to open again with **Open**, or a PNG with squares of 70, 100 or 140 pixels for a virtual tabletop. Pictures have a margin of one square, so a grid still lines up.
- **Print** fits the map on one A4 page, or prints it at an inch to a square over several.
- **Copy link** copies a link with the whole map in it, after the `#`, so it isn't sent to the site. Opening one doesn't replace your own map until you change something, and undo goes back to it. Links to big maps can be too long for some chat apps.
- **Player view** hides traps, labels, numbers and secret doors, and whatever can only be reached by a secret door. Prints, pictures and links copied from it are the same. A map file always has everything.
- **Full screen** shows only the map, as the players see it, for a TV on the table. With the size of the screen in inches, which **Screen size** under Map size sets too, its squares are an inch across. A map that doesn't fit can be dragged about. `V` shows the GM's map, and `F` or Escape goes back.
- **Title**: click it to type your own.
- Shortcuts: `G` generate, `B` blank map, `S` save, `O` open, `C` copy link, `D` download, `P` print, `V` player view, `F` full screen, `M` dark or light mode. `R` turns an object, and `Delete` removes what is selected with Move.

The code is in `public/map/toolbox/`: `floor.js` has the rules, `draw.js` and `things.js` the drawing, `map-file.js` the files and links, `paper.js` prints and pictures, and `toolbox.js` the page.

### The generator

`/map/generator/` is the earlier page. Download a map file there and open it in the map maker to go on with it. Links and saved maps from before the toolbox open there, and store a seed and your changes, so changing the generator can change what an old link shows. Map files don't change.

## Use the generator elsewhere

`public/map/maps/` is the whole generator, without the toolbox. The one-shot maker uses it for older links. The panel imports `public/kit/kit.js` from where it is here, and its page needs `kit.css` and `maps.css`.

```js
import { createMapPanel } from './maps/panel.js';

const maps = createMapPanel({ getTitle: () => 'My dungeon', changed: () => console.log(maps.query()) });
maps.open({ environment: 'indoors', rooms: 6 }, 'any-seed');
document.body.append(maps.element);
```

`changed` is called after each change, so that the page can put `maps.query()` in its address. `map.js`, `map-svg.js` and `params.js` work without a page, in Node too.

## What the generator makes

| Option | Values | Left out |
| --- | --- | --- |
| `width`, `height` | 10 to 60 squares | 30 and 20 |
| `environment` | `indoors`, `outdoors` | Random |
| `origin` | `natural`, `construct` | Random |
| `rooms` | 1 to 20 | 5, or as many as fit |
| `hatching`, `shadow` | 0 to 3 squares out from the walls, in dungeons and caves only. 3 fills all the rock | 0.8 and 0.9 |
| `edits` | Changes made by hand, as below | None |

| | Natural | Construct |
| --- | --- | --- |
| **Indoors** | Cave: chambers of odd shapes and sizes, with some pools, slopes, steps and boulders | Dungeon: square and round rooms, corridors, doors and pillars, and stairs in some |
| **Outdoors** | Forest: clearings among trees, with some of a river and bridge, a lake, a road and ruins | Town: streets, houses and a well. The rooms are the buildings to go inside |

`rows` has one character for each square, explained by `legend`. Walls are lines between squares: each of `walls` and `doors` is on the `west` or `north` side of the square it names. The edge of solid rock isn't listed as a wall. `stairs`, `slopes`, `bridges` and `houses` give the squares each one covers. A slope's `direction` is downhill.

Each room needs 6 by 6 squares inside a border of one, so 30 by 20 has space for 12. Asking for more than fit is an error. Room 1 is always nearest the way in.

### Changing a map by hand

On the generator’s page, drag a wall or a room's number to move it, click a dotted line for a wall and then a door, or click a square for a pillar and then a boulder. Indoors, the Stairs and Slope tools lay one where you drag, going downhill, and a click on one turns it round and then removes it. Walls that close off part of a room leave a void, which is solid rock indoors and has no number. A door into it makes it a numbered room. Closing off a space in solid rock digs out a new room. A wall stops one square from the edge of the map, and at the next room or house. Anything left outside the rooms is deleted, and passages are dug on to reach a room that has got smaller.

Each change is one step in `edits`, joined with underscores and taken in order, up to 6,000 characters:

| Step | Change |
| --- | --- |
| `m4.5.w.-3` | Moves the wall on the west (`w`) or north (`n`) side of square 4,5 by three squares, left or up if negative |
| `l4.5.n` | Changes the line on that side of the square: nothing, wall, door |
| `s4.5` | Changes what is on the square: nothing, pillar, boulder |
| `n4.5.7.8` | Moves the number on square 4,5 to square 7,8, if that is a free square in the same room |
| `t4.5.6.5.e` | Puts stairs on the squares from 4,5 to 6,5, going down to the east (`n`, `e`, `s` or `w`). Indoors only, on empty floor |
| `g4.5.6.5.e` | Puts a slope there instead |
| `c4.5` | Changes the stairs or slope on the square: turned round, then gone |

Squares are counted from 0 at the top left. A step that doesn't fit the map does nothing. The edits only make sense with the same seed, size and other choices, so changing those on the page clears them.

### Map files

A link holds a map as its seed and changes, so a later version of the generator could draw it differently. **Download**, then **Map file**, keeps the finished map instead, as JSON, and **Open map file** brings it back, ready for more changes. Its `version` is 1. The file has `format` (`rapid-map`), `version`, an optional `title`, the squares in `rows`, and the rooms, walls, doors, stairs and slopes. `map-file.js` in `public/map/maps/` writes and checks it. If the format has to change, raise `VERSION` there and convert older files as they are opened.

The map maker writes version 3, which has the `spaces` (rooms, passages and open ground), the `owner`, `ground` and `rough` of each square, and the `walls`, `opens` (gaps), `fittings` (doors and windows) and `things` on them. `map-file.js` in `public/map/toolbox/` checks it, and converts versions 1 and 2 as they are opened. In version 2, every room had a number of its own, and there were no markers but the way in. The generator can't open versions 2 or 3.

A map opened in the generator is kept in that browser, the last 20 of them, so a link to one doesn't work anywhere else. Send the file as well.
