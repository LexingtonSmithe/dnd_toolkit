/** Fills {{placeholders}}. Unknown ones stay visible as [name] so the DM can spot them. Values may hold placeholders too. */
export function render(template, values, depth = 0) {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) return `[${key}]`;
    const value = String(values[key]);
    return depth < 3 ? render(value, values, depth + 1) : value;
  });
}

export function renderAll(entry, values) {
  if (typeof entry === 'string') return render(entry, values);
  if (Array.isArray(entry)) return entry.map((item) => renderAll(item, values));
  if (entry && typeof entry === 'object') {
    return Object.fromEntries(Object.entries(entry).map(([k, v]) => [k, renderAll(v, values)]));
  }
  return entry;
}
