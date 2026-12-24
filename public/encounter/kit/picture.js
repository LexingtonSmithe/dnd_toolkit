// Draws the pages of a print layout as one PNG. A browser can draw HTML in a picture if it is inside an SVG that has
// everything it needs, so each page goes in one along with the styles and the font.

const PAGE = { width: 793, height: 1122 }; // A4, as in print.js
const GAP = 16;
const SHARPNESS = 2;
// More than this and some browsers give up.
const MOST_PIXELS = 64e6;
const LONGEST_SIDE = 16000;
// A page has the picture to itself, without the list beside it or a line round it.
const ALONE = `body, #print-view, #print-pages { display: block; min-height: 0; margin: 0; padding: 0; }
.page:not(.new-page) { outline: none; }`;

async function dataUri(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Couldn’t load ${url}.`);
  const reader = new FileReader();
  const read = new Promise((resolve, reject) => { reader.onload = () => resolve(reader.result); reader.onerror = reject; });
  reader.readAsDataURL(await response.blob());
  return read;
}

/** A stylesheet with the files it uses inside it. */
async function wholeStyle(href) {
  const response = await fetch(href);
  if (!response.ok) throw new Error(`Couldn’t load ${href}.`);
  const parts = (await response.text()).split(/url\(["']?((?!["']?(?:data:|#))[^"')]+)["']?\)/);
  return (await Promise.all(parts.map(async (part, i) => (i % 2 ? `url("${await dataUri(new URL(part, href))}")` : part)))).join('');
}

function make(tag, attributes, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** The styles that are in use now. */
export const stylesInUse = () => [...document.querySelectorAll('link[rel="stylesheet"]')].filter((link) => link.media !== 'not all').map((link) => link.href);

/** `papers` are the `.paper` elements from a layout, `styles` the addresses of the stylesheets for them, and `borders` the style of their boxes. */
export async function pictureOf(papers, { styles, borders }) {
  const css = [...await Promise.all(styles.map(wholeStyle)), ALONE].join('\n');
  const columns = Math.min(papers.length, Math.round(Math.sqrt(papers.length * (PAGE.height / PAGE.width))));
  const rows = Math.ceil(papers.length / columns);
  const [width, height] = [columns * (PAGE.width + GAP) + GAP, rows * (PAGE.height + GAP) + GAP];
  const scale = Math.min(SHARPNESS, Math.sqrt(MOST_PIXELS / (width * height)), LONGEST_SIDE / Math.max(width, height));

  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: Math.floor(width * scale), height: Math.floor(height * scale) });
  const pen = canvas.getContext('2d');
  pen.scale(scale, scale);
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, width, height);
  pen.lineWidth = 2;
  for (const [i, paper] of papers.entries()) {
    for (const control of paper.querySelectorAll('.tools, .resize')) control.remove();
    // The same elements around it as on the page, as the styles go by those.
    const body = make('body', {}, make('style', {}, css),
      make('div', { id: 'print-view', 'data-borders': borders },
        make('div', { id: 'print-pages' }, make('div', { class: 'page' }, paper))));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE.width * scale}" height="${PAGE.height * scale}" viewBox="0 0 ${PAGE.width} ${PAGE.height}">`
      + `<foreignObject width="${PAGE.width}" height="${PAGE.height}">${new XMLSerializer().serializeToString(body)}</foreignObject></svg>`;
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    const [x, y] = [GAP + (i % columns) * (PAGE.width + GAP), GAP + Math.floor(i / columns) * (PAGE.height + GAP)];
    pen.drawImage(image, x, y, PAGE.width, PAGE.height);
    if (papers.length > 1) {
      pen.strokeStyle = '#000';
      pen.strokeRect(x, y, PAGE.width, PAGE.height);
    }
  }
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  if (!blob) throw new Error('The picture is too big for this browser.');
  return blob;
}
