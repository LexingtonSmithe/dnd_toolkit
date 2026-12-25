// What is saved is kept twice: the choices that made it, for its link, and the finished `result`, so that it stays
// the same when a generator or its library changes. Entries from before results were kept only have the choices.

/** Whether two sets of choices are the same, whatever order they are in, leaving out any in `ignore`. */
export function sameChoices(a, b, ignore = []) {
  const inOrder = (query) => JSON.stringify(Object.entries(query).filter(([key]) => !ignore.includes(key)).map(([key, value]) => [key, String(value)]).sort());
  return inOrder(a) === inOrder(b);
}

/** The first entry for these choices with its result. `modern` brings the choices of an older entry up to date. */
export const findResult = (saved, query, { ignore, modern = (old) => old } = {}) => (
  saved.find((entry) => entry.result && sameChoices(modern(entry.query), query, ignore)));

// The choices as they would come from an address, which are always text.
const fromLink = (query) => Object.fromEntries(new URLSearchParams(query));

/** The same entries, with a result for any that has none and can still be made. Null if there is nothing to add. */
export function fillResults(saved, make, modern = (old) => old) {
  let added = 0;
  const filled = saved.map((entry) => {
    if (entry.result) return entry;
    try {
      const result = make(modern(fromLink(entry.query)));
      if (!result) return entry;
      added += 1;
      return { ...entry, result };
    } catch {
      return entry; // its link doesn't work any more either
    }
  });
  return added ? filled : null;
}
