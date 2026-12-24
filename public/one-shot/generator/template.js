/** Fills {{placeholders}}. Unknown ones stay visible as [name] so the DM can spot them. Values may hold placeholders too. */
export function render(template, values, depth = 0) {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) return `[${key}]`;
    const value = String(values[key]);
    return depth < 3 ? render(value, values, depth + 1) : value;
  });
}

/** Renders a template as [{ text, fact }], where `fact` marks the values of `keys`, so a page can make them stand out. */
export function renderParts(template, values, keys) {
  const marked = { ...values };
  for (const key of keys) if (Object.hasOwn(values, key)) marked[key] = `\uE000${values[key]}\uE001`;
  const parts = [];
  let depth = 0; // one value can hold another
  for (const piece of render(template, marked).split(/([\uE000\uE001])/)) {
    if (piece === '\uE000') depth++;
    else if (piece === '\uE001') depth--;
    else if (piece) parts.push({ text: piece, fact: depth > 0 });
  }
  return parts;
}

export function renderAll(entry, values) {
  if (typeof entry === 'string') return render(entry, values);
  if (Array.isArray(entry)) return entry.map((item) => renderAll(item, values));
  if (entry && typeof entry === 'object') {
    return Object.fromEntries(Object.entries(entry).map(([k, v]) => [k, renderAll(v, values)]));
  }
  return entry;
}
