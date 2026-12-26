# The world map maker

Draws lands and seas on a grid of small squares, a quarter of the size of those on a battle map, in black line art that prints well. A new map is an empty sea in the shape of your window.

- **Terrain** paints grass, plains, swamp, hills, mountains, desert, ocean or tundra, with a small, medium or large brush (1, 5 or 11 squares across).
- **Trees** are scattered with a brush, or placed one at a time. A click on one takes it away. The terrain decides the kind, and painting something else under a tree changes it, or removes it if nothing grows there:

  | Terrain | Tree |
  | --- | --- |
  | Grass | Oak |
  | Plains | Acacia |
  | Swamp | Dead tree |
  | Desert | Cactus |
  | Tundra | Pine |
  | Hills, mountains, ocean | None |

- **Paths** are rivers, roads or dotted lines. An end that is close to another path joins it, rivers stop at the coast, and trees and hills make way for rivers and roads. Click a path to take it away, or to change it to the type that is chosen.
- **Markers** are a farm, church, village, city, castle, tower, dock or bridge. Drag one to move it. A click takes it away, or changes it to the type that is chosen. A bridge turns to go along the road under it, or across the river.
- **Labels** name towns, seas and regions, each with its own lettering. Type a name, then click where it goes. On a marker, a town’s name goes underneath. Drag a label to move it. A click takes it away, and puts the name back in the box to correct or use again, or changes it to the type that is chosen.
- **Erase** rubs out trees, paths, markers and labels. It cuts a path where it is rubbed, and leaves the terrain.
- Zoom, undo, **Save**, **Open**, **Copy link**, **Download**, **Print** and the title work as in [the map maker](map.md). Pictures have squares of 16 or 32 pixels.
- Shortcuts: `B` blank map, `S` save, `O` open, `C` copy link, `D` download, `P` print, `G` show or hide the grid, `M` dark or light mode.

The code is in `public/world/`: `world.js` has the rules, `draw.js` the drawing, `world-file.js` the files and `app.js` the page. It uses the styles, links and pictures of the map maker's toolbox, in `public/map/toolbox/`, so changing those changes both.

To add a terrain, marker or kind of label, put it in `world.js`, and what it looks like in `draw.js`. The letters for terrain are in every saved map, so don't change those that are there.

## Map files

JSON, with `format` (`rapid-world`), `version` (1), an optional `title`, `width`, `height`, whether the `grid` is shown, and `terrain` as rows with a letter for each square. `trees` are `[x, y]`, `paths` have a `kind` and `points`, `markers` a `kind`, `x` and `y`, and `labels` the same with their `text`, all in squares from the top left corner. `readWorld` checks all of it, as a file or link could come from anywhere.
