// The map that goes with a one-shot: a ready-made one for its setting, or one made by the map generator, from an older
// link or saved in the other tools. Each is { title, state, look, text }, where `text` is what goes in a map file.
import { pick } from './generator/random.js';
import { openMap } from '../map/maps/map.js';
import { parseMap } from '../map/maps/params.js';
import { READY_MADE } from './ready-made-maps.js';
import { readMapText } from '../map/toolbox/map-file.js';

export const readText = (text) => ({ ...readMapText(text), text });

export const countMaps = (setting) => READY_MADE[setting].length;

/** A ready-made map for a setting. The seed decides which, and each `turn` moves on to the next. */
export const readyMap = (setting, seed, turn = 0) => readText(JSON.stringify(pick(seed, 'map', READY_MADE[setting], turn)));

/** A map from the choices in a link, or the file they were made on. Throws a ParamError if they don't work. */
export function generatedMap({ file: _id, ...choices }, seed, file) {
  const parsed = parseMap({ ...choices, seed: choices.seed || seed });
  const shading = Object.fromEntries(['hatching', 'shadow'].filter((name) => choices[name]).map((name) => [name, parsed[name]]));
  const made = file ? { file, edits: parsed.edits, ...shading } : parsed;
  const title = file?.title ?? openMap(made).map.name;
  return readText(JSON.stringify(openMap({ ...made, title }).save()));
}
