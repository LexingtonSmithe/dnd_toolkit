# The world map maker

Draws lands and seas on a grid of small squares, a quarter of the size of those on a battle map, in black line art that prints well. A new map is an empty sea in the shape of your window.

- **Terrain** paints grass, plains, swamp, desert, ocean or tundra, with a small, medium or large brush (1, 5 or 11 squares across). Roughness, for the larger two, goes from a solid brush through a ragged edge to a loose scatter of squares, and going over the same place again fills more in. Fill paints everything of one terrain that is joined to where you click. Each has a uniform fill of its own:

  | Terrain | Fill |
  | --- | --- |
  | Grass | Short upright strokes |
  | Plains | Longer slanted strokes |
  | Swamp | Scattered ripples |
  | Desert | Dots |
  | Ocean | Continuous waves, further apart than on a battle map |
  | Tundra | Bare |

- **Scenery** is trees, hills, mountains and volcanoes, scattered with a brush or placed one at a time. When placing one at a time, a click on one of the same type takes it away, and a click on a hill, mountain or volcano can change it to another. They stand on any land, and trees make way for them. The terrain decides the kind of tree, and painting something else under one changes it, or removes it if nothing grows there:

  | Terrain | Tree |
  | --- | --- |
  | Grass | Oak |
  | Plains | Acacia |
  | Swamp | Dead tree |
  | Desert | Cactus |
  | Tundra | Pine |
  | Ocean | None |

- **Paths** are rivers, roads or dotted lines. An end that is close to another path joins it, rivers stop at the coast, and trees and peaks make way for rivers and roads. Click a path to take it away, or to change it to the type that is chosen.
- **Points of interest** are a farm, church, village, city, castle, tower, dock, bridge, ruins, cave, standing stones, camp, temple or lighthouse. Trees and peaks make way for them. Drag one to move it, and the name of the town with it. A click takes it away, or changes it to the type that is chosen. A bridge turns to go along the road under it, or across the river, and a dock turns to go out from the shore.
- **Markers** are an arrow, skull, X, fire, mushroom, dragon, anchor, flag, crossed swords, crossed pickaxes, question mark or number, and go on top of anything. They move and change in the same way. An arrow points in the direction that is chosen, and a click with another direction turns it. A new number is the lowest that isn't on the map.
- **Labels** name towns, seas and regions, each with its own lettering. Type a name, then click where it goes. On a point of interest, a town’s name goes underneath. Drag a label to move it. A click takes it away, and puts the name back in the box to correct or use again, or changes it to the type that is chosen.
- **Erase** rubs out scenery, paths, points of interest, markers and labels. It cuts a path where it is rubbed, and leaves the terrain.
- **Map settings** are kept with the map, and undo works on them:
  - **Map size** is 40 to 240 squares each way. Changing it keeps the middle where it is, so space is added or cut off on both sides. New squares are ocean.
  - **Grid** can be shown or hidden. Its size is how many squares of the map are between the lines (1 to 10), and its opacity goes from 5% to 100%. The lines have gaps where they would cross, which get smaller as it gets stronger, and there are none at 100%. The terrain's strokes are spaced to sit inside the squares.
  - **Scale** is how many miles across a square is, and which corner the scale bar is in, if any. A new map has 6 miles to a square. Maps from before there was a scale have no bar until you choose a corner.
  - **Key** names each terrain that is on the map, once there are two or more, in a corner of its own or next to the scale bar. Maps from before there was a key have none until you choose a corner.
- Zoom, undo, **Save**, **Open**, **Copy link**, **Download**, **Print** and the title work as in [the map maker](map.md). Pictures have squares of 16 or 32 pixels.
- Shortcuts: `B` blank map, `S` save, `O` open, `C` copy link, `D` download, `P` print, `G` show or hide the grid, `M` dark or light mode.

The code is in `public/world/`: `world.js` has the rules, `draw.js` the drawing, `world-file.js` the files and `app.js` the page. It uses the styles, links and pictures of the map maker's toolbox, in `public/map/toolbox/`, so changing those changes both.

To add a terrain, point of interest (`PLACES`), marker or kind of label, put it in `world.js`, and what it looks like in `draw.js` (`FILLS` for a terrain). The letters for terrain are in every saved map, so don't change those that are there.

## Map files

JSON, with `format` (`rapid-world`), `version` (1), an optional `title`, `width`, `height`, the `grid` (whether it `isShown`, its `size` and its `opacity`, though it was only true or false in older maps), and `terrain` as rows with a letter for each square. `trees` are `[x, y]`, `peaks` have a `kind`, `x` and `y`, `paths` have a `kind` and `points`, `markers` a `kind`, `x` and `y` (they are the points of interest as well as the markers, and an arrow also has its `turn` in degrees and a number its `number`), `labels` the same with their `text`, and `scale` has the `miles` across a square and the `corner` of its bar, and `key` is the corner of the key, all in squares from the top left corner. `readWorld` checks all of it, as a file or link could come from anywhere.

Hills and mountains were once terrain, with the letters `h` and `m`. `readWorld` turns them into peaks on the land round them.
