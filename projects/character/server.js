// Optional local server: serves the site and offers the generator as a JSON API.
// The hosted site doesn't need it, because the generator runs in the browser.
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createCharacter, listOptions, readOptions, OptionError } from './public/generator/builder.js';
import { createSpellList, readSpellListOptions } from './public/generator/spelllist.js';
import { createRng, createSeed, rollStatDice } from './public/generator/utils.js';
import { ABILITIES, skillModifiers } from './public/generator/character.js';

const api = express.Router();

api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

api.get('/health', (req, res) => {
  res.json({ Message: "Hooray! Welcome to our api it's up and running!" });
});

api.get('/options', (req, res) => {
  res.json({ data: listOptions() });
});

api.get('/generateCharacter', (req, res) => {
  res.json({ data: createCharacter(readOptions(req.query)) });
});

api.get('/generateCharacterLite', (req, res) => {
  const character = createCharacter(readOptions(req.query));
  res.json({
    data: {
      'Seed': character.Seed,
      'Name': character.Name,
      'Race': { 'Race': character.Race.Race, 'Sub-Race': character.Race['Sub-Race'] },
      'Class': { 'Class': character.Class.Class, 'Sub-Class': character.Class['Sub-Class'] },
      'Background': character.Background.Name,
      'Appearance': character.Appearance,
      'Tool Proficiencies': character['Tool Proficiencies'],
      'Starting Equipment': character['Starting Equipment'],
    },
  });
});

api.get('/generateSpellList', (req, res) => {
  res.json({ data: createSpellList(readSpellListOptions(req.query)) });
});

api.get('/rollStats', (req, res) => {
  const rolled = rollStatDice(createRng(createSeed()));
  const scores = Object.fromEntries(ABILITIES.map((ability, i) => [ability, rolled[i]]));
  res.json({ stats: { 'Ability Scores': scores, 'Skills': skillModifiers(scores) } });
});

api.use((req, res) => {
  res.status(404).json({ error: 'No such endpoint' });
});

const app = express();
app.disable('x-powered-by');
app.use('/api', api);
app.use(express.static(fileURLToPath(new URL('public', import.meta.url))));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof OptionError) return res.status(400).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong' });
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 8080;
  app.listen(port, () => console.log(`Character generator running at http://localhost:${port}`));
}

export default app;
