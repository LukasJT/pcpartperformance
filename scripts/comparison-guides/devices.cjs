'use strict';
const L = require('./lib.cjs');
const { esc, num, p, ul, table } = L;

const LABELS = { Memory: ['Memory', 'GB', 0], 'Memory bandwidth': ['Memory bandwidth', 'GB/s', 0], 'Transfer rate': ['Memory speed', 'MT/s', 0], 'CPU cores': ['CPU cores', '', 0], 'CPU threads': ['CPU threads', '', 0], 'GPU FP32': ['GPU compute (FP32)', 'TFLOPS', 2], 'Storage capacity': ['Storage', 'GB', 0], 'Sequential read': ['SSD read speed', 'MB/s', 0], 'Display size': ['Screen size', 'in', 1], 'Display refresh': ['Refresh rate', 'Hz', 0], 'Battery capacity': ['Battery', 'Wh', 1] };

const NOTES = {
  'decklcd:deckoled': ['The OLED model keeps the same processor family but adds a 90 Hz HDR OLED screen, a larger 50 Wh battery and faster memory. For battery life and display quality it is the clear step up; for raw game performance the two are close.'],
  'deckoled:rogallyx': ['The ROG Ally X runs Windows 11 and has more memory, a larger battery and a 120 Hz screen; the Steam Deck OLED runs SteamOS with a 90 Hz OLED screen. The software difference is as important as the hardware: SteamOS is simpler for a Steam library, while Windows runs other launchers and Game Pass natively.'],
  'rogally:rogallyx': ['The Ally X keeps the same screen and Z1 Extreme processor family but doubles the battery to 80 Wh, raises memory to 24 GB and doubles storage. It is the better buy unless the original is much cheaper.'],
  'legiongo:legiongos': ['The Legion Go S is the more compact sibling with an 8-inch screen, while the original Legion Go has a larger 8.8-inch, 144 Hz display and detachable controllers.'],
  'legiongo:rogally': ['Both are Windows handhelds with AMD processors. The Legion Go’s bigger 8.8-inch, 144 Hz screen and detachable controllers trade against the Ally’s smaller, lighter 7-inch design.'],
  'msiclaw:rogally': ['The MSI Claw A1M uses an Intel Core Ultra processor, while the ROG Ally uses AMD’s Z1 Extreme. Driver maturity and game compatibility have differed between the two vendors, so check current reviews for the games you play.'],
  'deckoled:switch2': ['These are different kinds of device: the Switch 2 plays Nintendo’s game library and docks to a TV, while the Steam Deck OLED is a handheld PC for a Steam library. Choose by the games you want first.'],
  'switch:switcholed': ['The OLED model has a larger 7-inch OLED screen and 64 GB of storage, but the same processor and therefore the same game performance as the original Switch.'],
  'switch:switchlite': ['The Switch Lite is handheld-only with a smaller 5.5-inch screen and built-in controllers; it cannot dock to a TV. The standard Switch docks for TV play.'],
  'switch2:switcholed': ['The Switch 2 is a new generation with a 7.9-inch, 120 Hz screen and 256 GB of storage. Nintendo lists which Switch games are compatible and which receive Switch 2 upgrades.'],
  'ps5:seriesx': ['Both consoles use eight-core, 16-thread AMD CPUs and 16 GB of GDDR6. Microsoft lists 12 TFLOPS of GPU compute against Sony’s 10.28 TFLOPS; Sony’s SSD has a higher raw read speed. In practice, exclusive games and your existing library usually decide the purchase.'],
  'ps4pro:xboxonex': ['The Xbox One X lists 6 TFLOPS and 12 GB of memory against the PS4 Pro’s 4.2 TFLOPS and 8 GB, which is why many multi-platform games ran at higher resolution on the One X.'],
  'ps4:ps5': ['The PS5 multiplies GPU compute about 5.6 times over the original PS4 on paper, doubles memory and replaces the hard drive with a fast SSD, which is why load times fall so sharply.'],
  'ps5:seriess': ['The Series S is the smaller, cheaper digital-only console with 10 GB of memory and 4 TFLOPS of GPU compute; the PS5 has 16 GB and 10.28 TFLOPS. Expect lower resolutions on Series S in demanding games.'],
  'xboxone:xboxonex': ['The Xbox One X raised GPU compute from 1.31 to 6 TFLOPS and memory from 8 GB to 12 GB, enabling 4K output in many enhanced games.'],
  'ps5:ps5pro': null,
};

const WIN = { Memory: 'more memory', 'GPU FP32': 'more GPU compute', 'CPU threads': 'more CPU threads', 'Storage capacity': 'more built-in storage', 'Battery capacity': 'a bigger battery', 'Display refresh': 'a higher refresh-rate screen', 'Display size': 'a bigger screen', 'Sequential read': 'faster storage' };
const wins = (x, y) => Object.keys(WIN).filter(k => x.specs[k] != null && y.specs[k] != null && x.specs[k] > y.specs[k]).map(k => WIN[k]).slice(0, 3);
const name = d => d.name.replace(/ \(2020\)/, '').replace(/ \(512 GB\)/, '');

function article(a, b, ctx) {
  const A = name(a), B = name(b);
  const slug = L.slugify(A) + '-vs-' + L.slugify(B);
  const keys = Object.keys(LABELS).filter(k => a.specs[k] != null && b.specs[k] != null);
  const rows = [['Release year', String(a.year), String(b.year), '—'], ...keys.map(k => { const [label, unit, d] = LABELS[k]; return [label, num(a.specs[k], d) + (unit ? ' ' + unit : ''), num(b.specs[k], d) + (unit ? ' ' + unit : ''), a.specs[k] === b.specs[k] ? 'Same' : `${A}: ${L.pctText(a.specs[k], b.specs[k])}`]; })];
  const key = [a.id, b.id].sort().join(':');
  const note = NOTES[key] || NOTES[[b.id, a.id].join(':')] || ['Compare the games each device runs before the specifications: library and platform decide more purchases than hardware tables.'];
  const handheld = a.cat === 'handheld' || b.cat === 'handheld';
  const title = `${A} vs ${B}: Specs Compared and Which to Buy`;
  const metrics = keys.filter(k => ['Memory', 'CPU threads', 'GPU FP32', 'Storage capacity', 'Battery capacity', 'Display refresh'].includes(k)).slice(0, 4).map(k => ({ label: LABELS[k][0], unit: LABELS[k][1], values: [a.specs[k], b.specs[k]], digits: LABELS[k][2] }));
  const body = [
    `<p class="lead">${esc(note[0])}</p>`,
    table(`${A} vs ${B} specifications`, ['Specification', A, B, 'Difference'], rows),
    metrics.length ? L.pairBars('dv-' + slug, `${A} and ${B} specifications`, `${A} vs ${B}`, [A, B], metrics, 'Manufacturer specifications from our catalog.') : '',
    `<section id="use"><h2>${handheld ? 'Portability, screen and battery' : 'Performance and storage'}</h2>${p(handheld ? 'For handhelds, screen refresh rate, battery capacity and weight shape the experience as much as processor speed. A larger battery helps, but power-hungry games can still drain any handheld in a couple of hours; reviews with measured runtimes in demanding games are the best guide.' : 'Console GPU compute figures are useful for comparing hardware generations, but games are tuned per platform, so the same title can target different resolutions and frame rates. Check per-game reports for the titles you care about.')}</section>`,
    `<section id="choose"><h2>Which should you buy?</h2>${ul([`<strong>Choose the ${esc(A)}</strong> if ${wins(a, b).length ? 'you value ' + wins(a, b).join(' and ') : 'it is cheaper where you shop'}.`, `<strong>Choose the ${esc(B)}</strong> if ${wins(b, a).length ? 'you value ' + wins(b, a).join(' and ') : 'it is cheaper where you shop'}.`, 'Make sure the games you want are available on the platform first, then compare current prices for the exact storage configuration.'])}</section>`,
    L.trySection([['/learn/' + a.id + '.html', A + ' specifications'], ['/learn/' + b.id + '.html', B + ' specifications'], [handheld ? '/hardware/handhelds/' : '/hardware/consoles/', handheld ? 'Browse handhelds' : 'Browse consoles'], ['/performance/consoles/', 'Console game performance modes'], ...ctx.related(slug)]),
    L.sourceSection(L.sources([[A + ' official specifications', a.source], [B + ' official specifications', b.source]])),
  ].filter(Boolean).join('\n');
  return { slug, title, description: `${A} vs ${B} compared: ${keys.slice(0, 4).map(k => LABELS[k][0].toLowerCase()).join(', ')} and more, with advice on which one suits you.`, group: 'Handhelds and consoles compared', body, sources: [a.source, b.source], keys: [a.id, b.id], kind: 'device' };
}

const PAIRS = 'decklcd:deckoled deckoled:rogallyx rogally:rogallyx legiongo:legiongos legiongo:rogally msiclaw:rogally deckoled:switch2 switch:switcholed switch:switchlite switch2:switcholed ps5:seriesx ps4pro:xboxonex ps4:ps5 ps5:seriess xboxone:xboxonex deckoled:legiongos rogallyx:legiongos';

function pairs(devices) {
  const byId = new Map(devices.map(d => [d.id, d]));
  return PAIRS.split(' ').map(t => t.split(':').map(id => { const d = byId.get(id); if (!d) throw new Error('Unknown device ' + id); return d; }));
}

module.exports = { article, pairs };
