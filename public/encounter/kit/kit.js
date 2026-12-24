// Behaviour shared by the Rapid makers: the command bar, status line, tabs, locks and saved list.
// Nothing here knows what is being made.

/** Builds an element. Text is always added as text, never as HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

export function say(message) {
  document.getElementById('status').textContent = message;
}

// ---------- Pieces of a sheet ----------

/** A framed window with its title set into the top edge. */
export function section(title, ...children) {
  return el('section', { className: 'window' }, el('h3', { textContent: title }), ...children);
}

/** Layout is 'stacked' (label above), 'pairs' or 'row' (label beside). */
export function facts(entries, layout = 'stacked') {
  return el('dl', { className: `facts ${layout}` }, ...entries.map(([term, value]) => el('div', {},
    el('dt', { textContent: term }), el('dd', {}, value))));
}

/** A number in a box with its name above. */
export const box = (term, value) => el('div', { className: 'box' }, el('dt', { textContent: term }), el('dd', { textContent: value }));

export function bracketButton(label, onClick, props = {}) {
  const button = el('button', { type: 'button', className: 'bracketed', textContent: label, ...props });
  button.addEventListener('click', onClick);
  return button;
}

/** A value on a dotted line, with a button that keeps it the same on the next roll. */
export function lockRow({ label, value, locked, onToggle }) {
  const button = el('button', {
    type: 'button', className: 'lock', textContent: locked ? 'Locked' : 'Lock',
    'aria-label': `Lock ${label.toLowerCase()}`, 'aria-pressed': locked,
  });
  button.dataset.part = label;
  button.addEventListener('click', onToggle);
  return el('div', {}, el('dt', { textContent: label }), el('dd', {},
    el('span', { className: 'on-line' },
      el('span', { className: 'dots', 'aria-hidden': 'true', textContent: '.'.repeat(200) }), el('span', { textContent: value })),
    button));
}

/** A heading that can be typed over. Leaving it blank calls onChange with ''. */
export function titleField({ value, label, max, onChange }) {
  const field = el('span', {
    className: 'name', contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': label, title: `Type a ${label.toLowerCase()}`,
    spellcheck: false, textContent: value,
  });
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') field.textContent = value;
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    field.blur();
  });
  field.addEventListener('blur', () => {
    const typed = field.textContent.replace(/\s+/g, ' ').trim().slice(0, max).trim();
    if (typed !== value) onChange(typed);
    else field.textContent = value;
  });
  return field;
}

/** Tabs, as { id: label }, that keep every panel in the page, so that printing includes them all. */
export function createTabs(labels, title) {
  const names = Object.keys(labels);
  let current = names[0];
  const open = (name) => {
    current = name;
    for (const each of names) {
      const tab = document.getElementById(`tab-${each}`);
      tab.setAttribute('aria-selected', each === name);
      tab.tabIndex = each === name ? 0 : -1;
      document.getElementById(`panel-${each}`).hidden = each !== name;
    }
  };
  const bar = () => {
    const tabs = names.map((name) => {
      const tab = el('button', {
        type: 'button', id: `tab-${name}`, textContent: labels[name], tabIndex: name === current ? 0 : -1,
        role: 'tab', 'aria-selected': name === current, 'aria-controls': `panel-${name}`,
      });
      tab.addEventListener('click', () => open(name));
      return tab;
    });
    const list = el('div', { className: 'tabs', role: 'tablist', 'aria-label': title }, ...tabs);
    list.addEventListener('keydown', (event) => {
      const from = tabs.indexOf(event.target);
      const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (from < 0 || to === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      const next = (to + tabs.length) % tabs.length;
      open(names[next]);
      tabs[next].focus();
    });
    return list;
  };
  const panel = (name, ...children) => el('div', {
    id: `panel-${name}`, className: 'panel', hidden: name !== current, role: 'tabpanel', 'aria-labelledby': `tab-${name}`,
    'data-title': labels[name], // for a heading in print
  }, ...children);
  return { bar, panel, open };
}

// ---------- Command bar ----------

/** Single-key commands. `shortcutsNow` gives those in use, as { key: button id }. Ignored while typing or choosing from a list. */
export function setupShortcuts(shortcutsNow) {
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (document.querySelector('dialog[open]')) return;
    if (event.target.closest('select, textarea, input:not([type="checkbox"]), [contenteditable]')) return;
    const id = shortcutsNow()[event.key.toLowerCase()];
    if (id) document.getElementById(id).click();
  });
}

/** A menu that opens under a button. `actions` is keyed by each item's data-format. */
export function setupMenu(button, menu, actions) {
  const items = [...menu.children];
  const toggle = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', open);
  };
  button.addEventListener('click', () => {
    toggle(menu.hidden);
    if (!menu.hidden) items[0].focus();
  });
  for (const item of items) {
    item.addEventListener('click', () => {
      toggle(false);
      button.focus();
      actions[item.dataset.format]();
    });
  }
  // While the menu is open, its own letters come before the shortcuts for the whole page.
  menu.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const from = items.indexOf(event.target);
    const to = { ArrowUp: from - 1, ArrowDown: from + 1, Home: 0, End: items.length - 1 }[event.key];
    const chosen = items.find((item) => item.textContent[0].toLowerCase() === event.key.toLowerCase());
    if (to !== undefined) items[(to + items.length) % items.length].focus();
    else if (chosen) chosen.click();
    else if (event.key === 'Escape') {
      toggle(false);
      button.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.dropdown')) toggle(false);
  });
  menu.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !event.relatedTarget.closest('.dropdown')) toggle(false);
  });
}

/** The button is named after the mode it switches to, not the one in use. */
export function setupMode(button, label) {
  const root = document.documentElement;
  const other = () => (root.dataset.theme === 'dark' ? 'light' : 'dark');
  const name = () => { label.textContent = other() === 'light' ? 'Light' : 'Dark'; };
  name();
  button.addEventListener('click', () => {
    root.dataset.theme = other();
    name();
    store('theme', root.dataset.theme);
  });
}

export async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href);
    say('Link copied.');
  } catch {
    say('Couldn’t copy. Copy the address from the address bar instead.');
  }
}

/** Saves a PNG that takes a moment to make. `make` gives the picture. */
export async function savePicture(make, name) {
  say('Making the picture.');
  try {
    saveFile(await make(), 'image/png', name, 'png');
  } catch (error) {
    console.error(error);
    say('This browser couldn’t make the picture. Try PDF instead.');
  }
}

export function saveFile(text, type, name, extension) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const fileName = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'download'}.${extension}`;
  el('a', { href: url, download: fileName }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say(`Downloaded ${fileName}.`);
}

// ---------- Kept in this browser ----------

export function store(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false; // storage is blocked or full
  }
}

export function recall(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

/** Whether something kept in this browser can be listed. A damaged entry would stop the whole page. */
const isSaved = (entry) => typeof entry?.name === 'string' && Boolean(entry.query) && typeof entry.query === 'object';

/** Saved links, as { name, summary, query }, listed in #saved. */
export function createSaved(key) {
  const read = () => {
    const saved = recall(key);
    return Array.isArray(saved) ? saved.filter(isSaved) : [];
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const write = (saved) => {
    if (store(key, JSON.stringify(saved))) return true;
    say('This browser won’t let the page save anything.');
    return false;
  };
  const draw = () => {
    const saved = read();
    document.getElementById('saved').hidden = !saved.length;
    document.getElementById('saved-list').replaceChildren(...saved.map((entry) => {
      const remove = el('button', { type: 'button', textContent: 'Remove', 'aria-label': `Remove ${entry.name}` });
      remove.addEventListener('click', () => {
        if (write(read().filter((other) => !same(other.query, entry.query)))) draw();
      });
      return el('li', {},
        el('a', { href: `?${new URLSearchParams(entry.query)}` }, el('b', { textContent: entry.name }), el('span', { textContent: entry.summary ?? '' })),
        remove);
    }));
  };
  const add = (entry) => {
    const saved = read();
    if (saved.some((other) => same(other.query, entry.query))) say(`${entry.name} is already saved.`);
    else if (write([entry, ...saved])) {
      draw();
      say(`Saved ${entry.name} in this browser.`);
    }
  };
  draw();
  return { add };
}
