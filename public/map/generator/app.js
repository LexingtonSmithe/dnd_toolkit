// The page round the map generator: its address, title and commands. The generator itself is in maps/, which other projects use too.
import { copyLink, createSaved, el, saveFile, say, setupMenu, setupMode, setupShortcuts, titleField } from '../../kit/kit.js';
import { createMapPanel, ParamError } from '../maps/panel.js';
import { asPng } from '../toolbox/paper.js';

const TITLE_MOST = 64;
const sheet = document.getElementById('sheet');
let title = ''; // typed by hand
let file; // the opened file the map is from, if any

const shownTitle = () => title || maps.fileTitle() || maps.kind();
const maps = createMapPanel({ getTitle: shownTitle, changed: follow, actions: ['open'] });

function follow() {
  // A map that has just been opened comes with a name of its own.
  const { file: now } = maps.query();
  if (now && now !== file) title = '';
  file = now;
  setAddress();
  drawTitle();
}

/** What makes the map on screen. A map from a file has its seed inside. */
function address() {
  const query = maps.query();
  return { ...(title && { title }), ...(!query.file && { seed: maps.seed() }), ...query };
}

/** The address always describes what is on screen, so it can be shared. */
function setAddress(replace) {
  const url = `?${new URLSearchParams(address())}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
}

const heading = el('div', { className: 'title' });
function drawTitle() {
  document.title = `${shownTitle()} - Rapid Map Maker`;
  heading.replaceChildren(el('div', { className: 'naming' }, el('h2', {}, titleField({
    value: shownTitle(), label: 'Title', max: TITLE_MOST,
    onChange: (typed) => {
      title = typed;
      setAddress();
      drawTitle();
      say(`Now called ${shownTitle()}.`);
    },
  }))));
}

function openAddress() {
  const { title: named = '', ...query } = Object.fromEntries(new URLSearchParams(location.search));
  let message;
  title = named.trim().slice(0, TITLE_MOST);
  try {
    if (maps.open(query).lost) message = 'The map in this link came from a file this browser hasn’t opened, so here’s a new one.';
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    title = '';
    maps.open({});
    message = `That link didn’t work (not valid: ${Object.keys(error.fields).join(', ')}), so here’s a new map.`;
  }
  file = maps.query().file;
  setAddress(true);
  drawTitle();
  say(message ?? `${maps.summary()}.`);
}

document.getElementById('generate').addEventListener('click', () => {
  title = '';
  maps.newMap();
});
document.getElementById('copy').addEventListener('click', async () => {
  await copyLink();
  const status = document.getElementById('status');
  if (maps.query().file && status.textContent.startsWith('Link copied')) say('Link copied, but the map is only in this browser. Download the map file and send that too.');
});
document.getElementById('print').addEventListener('click', () => window.print());
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
const PNG_SCALE = 4; // times the size it is drawn at
async function savePng() {
  say('Making the picture.');
  try {
    const svg = maps.svg();
    const [width, height] = ['width', 'height'].map((side) => Number(new RegExp(`^<svg[^>]* ${side}="(\\d+)"`).exec(svg)[1]) * PNG_SCALE);
    const picture = await asPng(svg.replace(/ width="\d+" height="\d+"/, ` width="${width}" height="${height}"`), width, height);
    saveFile(picture, 'image/png', `${shownTitle()} map`, 'png');
  } catch {
    say('That picture is too big for this browser. Try the SVG instead.');
  }
}
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), { file: maps.saveMap, picture: maps.savePicture, png: savePng });
setupShortcuts(() => ({ g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' }));
const saved = createSaved('saved-maps');
document.getElementById('save').addEventListener('click', () => saved.add({ name: shownTitle(), summary: maps.summary(), query: address() }));
window.addEventListener('popstate', openAddress);

sheet.append(el('header', { className: 'window' }, heading), maps.element);
openAddress();
