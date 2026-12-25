// The page for tools that aren't made yet: which one it is, and something to watch.
import { countSaved, say, setupShortcuts } from '../kit/kit.js';
import { allSaved } from '../toolkit/saved.js';
import { PLANNED } from '../toolkit/tools.js';
import { drawScene, LOOP, RESTING } from './scene.js';

const tool = PLANNED.find(({ id }) => id === new URLSearchParams(location.search).get('for'));
if (tool) {
  document.title = `${tool.name} - The DnD Toolkit`;
  document.getElementById('name').textContent = tool.name;
  document.getElementById('summary').textContent = `${tool.summary} It isn’t made yet.`;
}
if (tool) document.querySelector(`.rail [href="/soon/?for=${tool.id}"]`)?.setAttribute('aria-current', 'page');
say(tool ? `The ${tool.name.toLowerCase()} maker is still being built. There have been setbacks.` : 'Still being built. There have been setbacks.');

// ---------- The scene ----------

const canvas = document.getElementById('scene');
const pause = document.getElementById('pause');
let time = 0; // seconds into the loop
let last = null; // when the last frame was drawn, or null while it is paused
let frame = 0;

function draw() {
  const { color, backgroundColor } = getComputedStyle(document.body);
  drawScene(canvas, time, { fore: color, back: backgroundColor });
}

function step(now) {
  // A tab that was out of sight carries on from where it was.
  time = (time + Math.min(0.1, (now - (last ?? now)) / 1000)) % LOOP;
  last = now;
  draw();
  frame = requestAnimationFrame(step);
}

function play(on) {
  cancelAnimationFrame(frame);
  last = null;
  pause.textContent = on ? 'Pause' : 'Play';
  if (on) frame = requestAnimationFrame(step);
  else draw();
}

let isPlaying = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!isPlaying) time = RESTING;
play(isPlaying);
pause.addEventListener('click', () => {
  isPlaying = !isPlaying;
  play(isPlaying);
});
new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ['data-theme'] });

setupShortcuts(() => ({ b: 'backup', r: 'restore', m: 'mode', p: 'pause' }));
const count = async () => countSaved((await allSaved()).length);
count();
window.addEventListener('storage', count);
