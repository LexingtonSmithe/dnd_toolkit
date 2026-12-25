// The parts that every page has: the rail, its menus, the More menu, dark mode and backups. scripts/pages.js writes the HTML for them.
import { setupMode } from '../kit/kit.js';
import { setupBackups } from './backups.js';

/** Shows a panel while its button is pressed in. Escape, or anything outside it, closes it. */
function setupPanel(button, panel) {
  const isOpen = () => 'open' in panel.dataset;
  const toggle = (open) => {
    if (open === isOpen()) return;
    if (open) panel.dataset.open = '';
    else delete panel.dataset.open;
    button.setAttribute('aria-expanded', open);
  };
  button.addEventListener('click', () => toggle(!isOpen()));
  const isOutside = (target) => !panel.contains(target) && !button.contains(target);
  // Before anything it does, as a button in a list can be gone by the end of its own click.
  document.addEventListener('click', ({ target }) => { if (isOpen() && isOutside(target)) toggle(false); }, true);
  document.addEventListener('focusin', ({ target }) => { if (isOpen() && isOutside(target)) toggle(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen() || event.defaultPrevented) return;
    if (panel.contains(document.activeElement)) button.focus();
    toggle(false);
  });
  return toggle;
}

const get = (id) => document.getElementById(id);

setupPanel(get('tools-button'), get('tools-menu'));

const saved = get('saved');
// The map maker has a box of its own for these.
if (saved instanceof HTMLDialogElement) get('saved-button').addEventListener('click', () => saved.showModal());
else if (get('saved-button') instanceof HTMLButtonElement) setupPanel(get('saved-button'), saved);

const extra = get('extra');
if (extra) {
  const toggle = setupPanel(get('more'), extra);
  // A shortcut can press one of these while they are put away, and a menu needs to be seen before it can have the focus.
  extra.addEventListener('click', ({ target }) => { if (target.closest('[aria-haspopup]')) toggle(true); }, true);
  extra.addEventListener('click', ({ target }) => { if (target.closest('button') && !target.closest('[aria-haspopup]')) toggle(false); });
}

setupMode(get('mode'), get('other-mode'));
if (get('backup')) setupBackups();
