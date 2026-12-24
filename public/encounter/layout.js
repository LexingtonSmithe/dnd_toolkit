// What can be printed, and where it starts. kit/print.js does the arranging.

/** A copy with nothing in it to click: text and rolls stay, and other buttons go. */
function plain(original) {
  const copy = original.cloneNode(true);
  copy.querySelector('.change')?.remove();
  // What is picked in a dropdown isn't copied with it.
  const picked = [...original.querySelectorAll('select:not(#add-enemy)')].map((select) => select.selectedOptions[0].text);
  copy.querySelectorAll('select').forEach((select, i) => select.replaceWith(picked[i]));
  for (const field of copy.querySelectorAll('.name, .dice')) field.replaceWith(field.textContent);
  for (const button of copy.querySelectorAll('button')) button.remove();
  return copy;
}

/** Everything on the sheet, as { boxes, rows } for openPrint. Widths are out of 24 columns. */
export function printLayout(sheet, credit) {
  const boxes = [{ id: 'box-details', group: 'The fight', title: 'Title and party', node: plain(sheet.querySelector('header')), size: { w: 24, min: 8 } }];
  const rows = [['box-details']];
  sheet.querySelectorAll('section.window').forEach((original, i) => {
    const node = plain(original);
    const enemy = node.matches('.statblock');
    const flow = node.querySelector('.columns, .read, .stack');
    const id = `box-${i + 1}`;
    boxes.push({
      id, node, title: node.querySelector('h3').textContent, group: enemy ? 'Stat blocks' : 'The fight',
      size: enemy ? { w: 24, min: 8 } : { w: 12, min: 7 }, flow: flow.children.length ? flow : null, whole: true, ...(enemy && { credit }),
    });
    const beside = original.closest('.pair');
    if (beside && beside.firstElementChild !== original) rows.at(-1).push(id);
    else rows.push([id]);
  });
  return { boxes, rows };
}
