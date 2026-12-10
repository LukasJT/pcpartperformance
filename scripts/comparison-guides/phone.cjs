'use strict';
const L = require('./lib.cjs');
const { esc, num, p, ul, table, pick } = L;

const CARD = ['ISO/IEC 7810 ID-1 card format (85.60 × 53.98 mm)', 'https://www.iso.org/standard/70483.html'];

function load() {
  return require('../phone-data.cjs').map(ph => {
    const v = k => (ph.fields[k] && ph.fields[k].value != null ? ph.fields[k].value : null);
    const res = typeof v('resolution') === 'string' ? v('resolution').split('×').map(x => Number(x.trim())) : null;
    return { id: ph.id, name: ph.name, h: v('height'), w: v('width'), d: v('depth'), g: v('weight'), diag: v('diagonal'), res: res && res.every(Number.isFinite) ? res : null, soc: v('soc'), storage: v('storage'), source: ph.fields.height.source };
  });
}

const maker = ph => /^iPhone/.test(ph.name) ? 'Apple' : /^Pixel/.test(ph.name) ? 'Google' : /^Galaxy/.test(ph.name) ? 'Samsung' : 'OnePlus';
const foldable = ph => /Flip/.test(ph.name);
const footprint = ph => ph.h * ph.w;
const volume = ph => (ph.h * ph.w * ph.d) / 1000;
const ppi = ph => (ph.res && ph.diag ? Math.hypot(ph.res[0], ph.res[1]) / ph.diag : null);
function displayArea(ph) {
  if (!ph.res || !ph.diag) return null;
  const [a, b] = ph.res;
  return ph.diag * ph.diag * (a * b) / (a * a + b * b) * 645.16;
}
const ratio = ph => { const area = displayArea(ph); return area ? (area / footprint(ph)) * 100 : null; };

function outline(id, phones, caption) {
  const scale = 2, gapX = 40, pad = 24;
  const cardW = 53.98 * scale, cardH = 85.6 * scale;
  const maxH = Math.max(...phones.map(ph => ph.h), 85.6) * scale;
  let x = 0;
  const parts = [];
  for (const [i, ph] of phones.entries()) {
    const w = ph.w * scale, h = ph.h * scale, y = pad + (maxH - h);
    parts.push(`<rect x="${x}" y="${y}" width="${L.round(w, 1)}" height="${L.round(h, 1)}" rx="${L.round(9 * scale, 1)}" fill="none" stroke="${L.COLORS[i]}" stroke-width="3"/>`);
    parts.push(`<g font-family="system-ui" font-size="13" fill="currentColor"><text x="${x}" y="14">${esc(ph.name)}</text><text x="${x}" y="${pad + maxH + 18}">${esc(num(ph.w, 1) + ' × ' + num(ph.h, 1) + ' mm')}</text></g>`);
    x += w + gapX;
  }
  const y = pad + (maxH - cardH);
  parts.push(`<rect x="${x}" y="${y}" width="${L.round(cardW, 1)}" height="${L.round(cardH, 1)}" rx="6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>`);
  parts.push(`<g font-family="system-ui" font-size="13" fill="currentColor"><text x="${x}" y="14">Bank card</text><text x="${x}" y="${pad + maxH + 18}">54 × 85.6 mm</text></g>`);
  const width = L.round(x + cardW + 4);
  const desc = phones.map(ph => `${ph.name}: ${ph.w} mm wide by ${ph.h} mm tall`).join('; ') + '; a standard bank card is 54 by 85.6 mm.';
  return `<figure class="research-figure expansion-figure"><svg viewBox="0 0 ${width} ${L.round(pad + maxH + 30)}" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">Front outlines drawn to the same scale</title><desc id="${id}-desc">${esc(desc)}</desc>${parts.join('')}</svg><figcaption>${esc(caption)}</figcaption></figure>`;
}

function mm(x, y, unit = 'mm', digits = 1) {
  const d = x - y;
  if (Math.abs(d) < 0.05) return 'Same';
  return (d > 0 ? '+' : '−') + num(Math.abs(d), digits) + ' ' + unit;
}

function rows(a, b) {
  const r = [
    ['Height', num(a.h, 1) + ' mm', num(b.h, 1) + ' mm', mm(a.h, b.h)],
    ['Width', num(a.w, 1) + ' mm', num(b.w, 1) + ' mm', mm(a.w, b.w)],
    ['Thickness', num(a.d, 2) + ' mm', num(b.d, 2) + ' mm', mm(a.d, b.d, 'mm', 2)],
  ];
  if (a.g && b.g) r.push(['Weight', a.g + ' g', b.g + ' g', mm(a.g, b.g, 'g', 0)]);
  if (a.diag && b.diag) r.push(['Screen diagonal', a.diag + ' in', b.diag + ' in', mm(a.diag, b.diag, 'in', 2)]);
  if (a.res && b.res) r.push(['Resolution', a.res.join(' × '), b.res.join(' × '), '']);
  if (ppi(a) && ppi(b)) r.push(['Pixel density (calculated)', num(ppi(a)) + ' ppi', num(ppi(b)) + ' ppi', mm(ppi(a), ppi(b), 'ppi', 0)]);
  r.push(['Front footprint', num(footprint(a) / 100, 1) + ' cm²', num(footprint(b) / 100, 1) + ' cm²', mm(footprint(a) / 100, footprint(b) / 100, 'cm²')]);
  if (a.soc && b.soc) r.push(['Chip', a.soc, b.soc, '']);
  return r.map(row => row.map(cell => cell === '' ? '—' : cell));
}

function article(a, b, ctx) {
  const slug = L.slugify(a.name) + '-vs-' + L.slugify(b.name) + '-size';
  const title = pick(slug, [`${a.name} vs ${b.name} Size Comparison: Dimensions, Weight and Screen`, `${a.name} vs ${b.name}: Which Is Bigger? Size and Weight Compared`, `${a.name} vs ${b.name} Size: How Different Do They Feel?`]);
  const bigger = footprint(a) >= footprint(b) ? a : b, smaller = bigger === a ? b : a;
  const description = `${a.name} vs ${b.name} size: ${a.h} × ${a.w} × ${a.d} mm vs ${b.h} × ${b.w} × ${b.d} mm${a.g && b.g ? `, ${a.g} g vs ${b.g} g` : ''}. Scale outlines, screen and pocket comparison.`;
  const footDiff = ((footprint(bigger) - footprint(smaller)) / footprint(smaller)) * 100;
  const lead = [];
  lead.push(`The ${bigger.name} is the larger phone: ${num(Math.abs(bigger.h - smaller.h), 1)} mm ${bigger.h >= smaller.h ? 'taller' : 'shorter'} and ${num(Math.abs(bigger.w - smaller.w), 1)} mm ${bigger.w >= smaller.w ? 'wider' : 'narrower'}, with a front footprint ${num(footDiff)}% larger than the ${smaller.name}.`);
  if (a.g && b.g) lead.push(a.g === b.g ? `Both weigh ${a.g} g.` : `The ${a.g < b.g ? a.name : b.name} is ${Math.abs(a.g - b.g)} g lighter (${Math.min(a.g, b.g)} g vs ${Math.max(a.g, b.g)} g).`);
  if (a.diag && b.diag) lead.push(a.diag === b.diag ? `They share a ${a.diag}-inch screen diagonal.` : `The ${a.diag > b.diag ? a.name : b.name} has the bigger screen at ${Math.max(a.diag, b.diag)} inches vs ${Math.min(a.diag, b.diag)} inches.`);
  if (foldable(a) || foldable(b)) lead.push(`Dimensions for the ${foldable(a) ? a.name : b.name} are for the unfolded phone; folded, it is roughly half as tall and about twice as thick.`);

  const s = [];
  s.push(`<section id="hand"><h2>In the hand: width and thickness</h2>`);
  const dw = Math.abs(a.w - b.w);
  s.push(p(`Width is the dimension your hand feels most, because it sets how far your thumb has to stretch across the screen and how securely your fingers wrap around the sides. ${dw < 1 ? `At ${num(a.w, 1)} mm and ${num(b.w, 1)} mm, the two are effectively the same width, so the difference in grip will come down to edge shape and the case you use.` : `The ${a.w < b.w ? a.name : b.name} is ${num(dw, 1)} mm narrower, ${dw >= 3 ? 'a difference most people notice immediately when reaching for the far corner of the screen' : 'a small but noticeable difference for one-handed typing'}.`}`));
  s.push(p(`Thickness is ${num(a.d, 2)} mm for the ${esc(a.name)} and ${num(b.d, 2)} mm for the ${esc(b.name)}. These figures exclude the camera bump, which can add several millimetres and makes a phone rock on a table. A typical protective case adds roughly 1–3 mm on each side, so a case can matter as much as the difference between these two phones.`));
  s.push('</section>');

  s.push(`<section id="pocket"><h2>Pocket and weight</h2>`);
  s.push(p(`Height decides whether a phone sits below the top of a jeans pocket. The ${esc(a.h > b.h ? a.name : b.name)} is ${num(Math.abs(a.h - b.h), 1)} mm taller. ${volume(a) && volume(b) ? `By outside dimensions, the ${esc(a.name)} occupies about ${num(volume(a), 1)} cm³ and the ${esc(b.name)} about ${num(volume(b), 1)} cm³.` : ''}`));
  if (a.g && b.g) s.push(p(`Weight is ${a.g} g against ${b.g} g. ${Math.abs(a.g - b.g) >= 25 ? 'A gap of 25 g or more is easy to feel during long reading or video sessions, especially when holding the phone above your face.' : 'A gap this small is hard to notice once either phone is in a case.'}`));
  s.push('</section>');

  if (a.diag && b.diag) {
    s.push(`<section id="screen"><h2>Screen size and sharpness</h2>`);
    const ra = ratio(a), rb = ratio(b);
    s.push(p(`Diagonal size alone can mislead, because taller, narrower screens have less area at the same diagonal. ${displayArea(a) && displayArea(b) ? `Using each phone’s resolution to work out the aspect ratio, the ${esc(a.name)} has an estimated ${num(displayArea(a) / 100, 1)} cm² of display and the ${esc(b.name)} about ${num(displayArea(b) / 100, 1)} cm². That puts the display at roughly ${num(ra)}% and ${num(rb)}% of each phone’s front, before rounded corners and cutouts are subtracted.` : ''}`));
    if (ppi(a) && ppi(b)) s.push(p(`Calculated pixel density is ${num(ppi(a))} ppi for the ${esc(a.name)} and ${num(ppi(b))} ppi for the ${esc(b.name)}. ${Math.min(ppi(a), ppi(b)) >= 400 ? 'Both are sharp enough that most people cannot see individual pixels at a normal viewing distance.' : 'The lower-density screen can look slightly softer with small text, though at normal distance the difference is modest.'}`));
    s.push('</section>');
  }

  s.push(`<section id="choose"><h2>Which size suits you?</h2>`);
  s.push(ul([`<strong>Pick the ${esc(smaller.name)}</strong> if one-handed use, smaller pockets or lighter weight matter most.`, `<strong>Pick the ${esc(bigger.name)}</strong> if you watch video, read, or play games on your phone and want ${bigger.diag && smaller.diag && bigger.diag > smaller.diag ? 'the larger screen' : 'a larger body to hold'}.`, 'If you can, hold a phone of similar width in a shop, or cut a paper template from the measurements above and carry it for a day.']));
  s.push(p('Size is only one part of the choice. Check software update support, battery life tests and camera reviews for the exact models before buying, especially for older phones bought used.'));
  s.push('</section>');

  const src = L.sources([[`${maker(a)} ${a.name} technical specifications`, a.source], [`${maker(b)} ${b.name} technical specifications`, b.source], CARD]);
  const body = [
    `<p class="lead">${esc(lead.join(' '))}</p>`,
    L.contents([['hand', 'In the hand'], ['pocket', 'Pocket and weight'], ...(a.diag && b.diag ? [['screen', 'Screen']] : []), ['choose', 'Which size']]),
    table(`${a.name} vs ${b.name} dimensions`, ['Measurement', a.name, b.name, `${a.name} difference`], rows(a, b)),
    outline('ph-' + slug, [a, b], 'Outlines drawn from manufacturer dimensions at the same scale, beside a standard bank card for reference. Corner radius is illustrative.'),
    ...s,
    L.trySection([['/phones/' + a.id + '/', `${a.name} details`], ['/phones/' + b.id + '/', `${b.name} details`], ['/phones/', 'Compare more phone sizes'], ['/blog/phone-body-size-vs-screen-diagonal/', 'Why screen diagonal is not phone size'], ['/blog/choose-smaller-phone-practical-checklist/', 'Choosing a smaller phone: checklist'], ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'Phone size comparisons', body, sources: src.map(([, u]) => u), keys: [a.id, b.id], kind: 'phone' };
}

const PAIRS = `iphone-16:iphone-17-pro iphone-16-pro:iphone-17-pro iphone-15-pro-max:iphone-17-pro-max iphone-17-pro:iphone-17-pro-max iphone-16-pro:iphone-15-pro-max
iphone-13:iphone-16 iphone-13:iphone-16-pro iphone-13-pro:iphone-16-pro iphone-13-pro:iphone-13-pro-max iphone-13-pro-max:iphone-15-pro-max iphone-13-pro-max:iphone-17-pro-max
iphone-14-pro:iphone-16-pro iphone-14-pro:iphone-17-pro iphone-14-pro:iphone-15-pro-max iphone-12-pro:iphone-13-pro iphone-12-pro:iphone-14-pro iphone-12-mini:iphone-13 iphone-12-mini:iphone-16
iphone-12-mini:iphone-8 iphone-11:iphone-13 iphone-11:iphone-16 iphone-11:iphone-xr iphone-11:iphone-11-pro iphone-11-pro:iphone-11-pro-max iphone-11-pro:iphone-12-pro iphone-11-pro:iphone-13-pro
iphone-11-pro-max:iphone-13-pro-max iphone-11-pro-max:iphone-15-pro-max iphone-x:iphone-xs iphone-x:iphone-11-pro iphone-xs:iphone-13 iphone-xr:iphone-13 iphone-xr:iphone-16 iphone-8:iphone-x
iphone-8:iphone-8-plus iphone-8-plus:iphone-11-pro-max iphone-8-plus:iphone-xr iphone-7:iphone-8 iphone-6:iphone-7 iphone-6:iphone-8 iphone-7:iphone-12-mini iphone-7:iphone-13 iphone-12-mini:iphone-13-pro
iphone-16:galaxy-s25 iphone-16-pro:galaxy-s25 iphone-16-pro:pixel-9-pro iphone-17-pro:pixel-9-pro iphone-17-pro:galaxy-s25 iphone-17-pro-max:galaxy-s23-ultra iphone-15-pro-max:galaxy-s23-ultra
iphone-15-pro-max:pixel-8-pro iphone-13:galaxy-s22 iphone-13:pixel-6 iphone-13-pro:galaxy-s22 iphone-13-pro-max:galaxy-s22-ultra iphone-12-pro:galaxy-s21 iphone-11:galaxy-s10 iphone-11-pro:galaxy-s10
iphone-x:galaxy-s8 iphone-14-pro:pixel-7-pro iphone-14-pro:galaxy-s22 iphone-17-pro-max:pixel-9-pro iphone-16:pixel-9-pro
pixel-9:pixel-9-pro pixel-9-pro:pixel-8-pro pixel-8-pro:pixel-7-pro pixel-7-pro:pixel-6-pro pixel-6:pixel-6-pro pixel-6:pixel-6a pixel-6a:pixel-5 pixel-5:pixel-6 pixel-9:galaxy-s25 pixel-9-pro:galaxy-s25
pixel-6:galaxy-s21 pixel-7-pro:galaxy-s22-ultra pixel-8-pro:galaxy-s23-ultra pixel-6a:galaxy-a23-5g pixel-9:pixel-6
galaxy-s25:galaxy-s22 galaxy-s25:galaxy-s21 galaxy-s22:galaxy-s21 galaxy-s21:galaxy-s21-fe galaxy-s21:galaxy-s10 galaxy-s10:galaxy-s8 galaxy-s8:galaxy-s3 galaxy-s21-ultra:galaxy-s22-ultra
galaxy-s22-ultra:galaxy-s23-ultra galaxy-s20-ultra:galaxy-s21-ultra galaxy-z-flip3:galaxy-s21 oneplus-7-pro:galaxy-s10 oneplus-7-pro:pixel-7-pro galaxy-a23-5g:galaxy-s21-fe galaxy-s23-ultra:galaxy-s25`;
const SKIP = new Set(['iphone-16:iphone-16-pro', 'iphone-16:pixel-9']);

function pairs(phones) {
  const byId = new Map(phones.map(ph => [ph.id, ph]));
  const seen = new Set();
  const out = [];
  for (const token of PAIRS.split(/\s+/).filter(Boolean)) {
    const [x, y] = token.split(':');
    const key = [x, y].sort().join(':');
    if (seen.has(key) || SKIP.has(x + ':' + y) || SKIP.has(y + ':' + x)) continue;
    const a = byId.get(x), b = byId.get(y);
    if (!a || !b) throw new Error('Unknown phone in pair ' + token);
    seen.add(key);
    out.push([a, b]);
  }
  return out;
}

module.exports = { load, article, pairs, footprint, ppi, displayArea, ratio, outline, maker, foldable, CARD };
