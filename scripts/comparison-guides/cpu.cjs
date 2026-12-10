'use strict';
const L = require('./lib.cjs');
const { esc, num, pctText, p, ul, table, pick } = L;

const VCACHE = ['AMD explanation of 3D V-Cache', 'https://www.amd.com/en/products/processors/technologies/3d-v-cache.html'];
const AM5 = ['AMD AM5 chipset and processor compatibility', 'https://www.amd.com/en/products/processors/chipsets/am5.html'];
const AM4 = ['AMD AM4 chipset and processor families', 'https://www.amd.com/en/products/processors/chipsets/am4.html'];
const SOCKETS = ['Intel desktop socket comparison', 'https://www.intel.com/content/www/us/en/support/articles/000056725/processors.html'];
const AMD_BIOS = ['AMD BIOS updates for processor support', 'https://www.amd.com/en/resources/support-articles/faqs/cpu-99.html'];
const SIXCORE = ['TechSpot tests of six-core gaming performance', 'https://www.techspot.com/review/2842-cpu-six-cores-enough-gaming/'];

const short = cpu => cpu.name.replace(/^Ryzen Threadripper /, 'Threadripper ');
const socket = cpu => (cpu.architecture.split('·')[1] || '').trim();
const family = cpu => cpu.architecture.split('·')[0].trim();
const hybrid = cpu => cpu.brand === 'Intel' && /Alder|Raptor|Arrow/.test(cpu.architecture);
const x3d = cpu => /X3D/.test(cpu.name);

function memory(cpu) {
  const s = socket(cpu);
  if (/AM5|LGA1851|sTR5/.test(s)) return 'DDR5';
  if (/LGA1700/.test(s)) return 'DDR5 or DDR4 (depends on the motherboard)';
  if (/AM4|LGA1200|LGA1151|TR4|sTRX4|sWRX8|LGA2066|LGA2011-3/.test(s)) return /LGA2011-3/.test(s) ? 'DDR4' : 'DDR4';
  if (/LGA115[05]|AM3\+/.test(s)) return 'DDR3';
  return 'Check the platform specification';
}

function platformSource(cpu) {
  const s = socket(cpu);
  if (/AM5/.test(s)) return AM5;
  if (/AM4/.test(s)) return AM4;
  if (cpu.brand === 'Intel') return SOCKETS;
  return null;
}

function rows(a, b) {
  const r = [];
  const add = (label, key, unit, digits = 0) => {
    const x = a.specs[key], y = b.specs[key];
    if (x == null || y == null) return;
    r.push([label, num(x, digits) + (unit ? ' ' + unit : ''), num(y, digits) + (unit ? ' ' + unit : ''), x === y ? 'Same' : `${short(a)}: ${pctText(x, y)}`]);
  };
  r.push(['Architecture', family(a), family(b), family(a) === family(b) ? 'Same' : 'Different']);
  r.push(['Socket', socket(a), socket(b), socket(a) === socket(b) ? 'Same socket' : 'Different platforms']);
  r.push(['Memory type', memory(a), memory(b), memory(a) === memory(b) ? 'Same' : 'Different']);
  add('Cores', 'CPU cores', '');
  add('Threads', 'CPU threads', '');
  add('Max boost clock', 'Boost clock', 'GHz', 1);
  add('Base clock', 'Base clock', 'GHz', 1);
  add('L3 cache', 'L3 cache', 'MB');
  add('Rated TDP / base power', 'CPU TDP', 'W');
  r.push(['Release year', String(a.year), String(b.year), a.year === b.year ? 'Same year' : Math.abs(a.year - b.year) + (Math.abs(a.year - b.year) === 1 ? ' year apart' : ' years apart')]);
  return r;
}

function article(a, b, ctx) {
  const A = short(a), B = short(b);
  const slug = L.slugify(A) + '-vs-' + L.slugify(B);
  const ca = a.specs['CPU cores'], cb = b.specs['CPU cores'], ta = a.specs['CPU threads'], tb = b.specs['CPU threads'];
  const la = a.specs['L3 cache'], lb = b.specs['L3 cache'], ka = a.specs['Boost clock'], kb = b.specs['Boost clock'];
  const wa = a.specs['CPU TDP'], wb = b.specs['CPU TDP'];
  const sameSocket = socket(a) === socket(b);
  const gap = Math.abs(a.year - b.year);
  const [older, newer] = a.year <= b.year ? [a, b] : [b, a];
  const title = gap >= 4
    ? `${short(older)} vs ${short(newer)}: How Much Faster Is the Upgrade? Specs Compared`
    : pick(slug, [`${A} vs ${B}: Cores, Cache and Gaming Compared`, `${A} vs ${B}: Which CPU Should You Buy?`, `${A} vs ${B}: Processor Comparison`]);
  const description = `${A} vs ${B}: ${ca}C/${ta}T vs ${cb}C/${tb}T, ${num(la)} MB vs ${num(lb)} MB L3, ${socket(a)}${sameSocket ? '' : ' vs ' + socket(b)}. Gaming, productivity and upgrade advice.`;

  const lead = [];
  lead.push(ca === cb && ta === tb ? `Both processors have ${ca} cores and ${ta} threads.` : `The ${ta > tb ? A : B} has more threads (${Math.max(ta, tb)} vs ${Math.min(ta, tb)}), which helps rendering, compiling and other work that scales across cores.`);
  if (la !== lb) lead.push(`The ${la > lb ? A : B} has ${num(Math.max(la, lb))} MB of L3 cache against ${num(Math.min(la, lb))} MB${x3d(la > lb ? a : b) ? ', thanks to AMD 3D V-Cache, which many games benefit from' : ''}.`);
  lead.push(sameSocket ? `They share the ${socket(a)} socket, so a supported motherboard can take either chip with the right BIOS.` : `They use different platforms (${socket(a)} and ${socket(b)}), so switching between them means a new motherboard${memory(a) !== memory(b) ? ' and memory' : ''}.`);

  const metrics = [{ label: 'Cores', values: [ca, cb] }, { label: 'Threads', values: [ta, tb] }, { label: 'L3 cache', unit: 'MB', values: [la, lb] }, { label: 'Max boost', unit: 'GHz', values: [ka, kb], digits: 1 }];
  const figure = L.pairBars('cpu-' + slug, `${A} and ${B} core, cache and clock specifications`, `${A}: ${ca} cores, ${ta} threads, ${la} MB L3, ${ka} GHz. ${B}: ${cb} cores, ${tb} threads, ${lb} MB L3, ${kb} GHz.`, [A, B], metrics, 'Manufacturer specifications from our catalog. Each metric is scaled to the larger of the two values.');

  const s = [];
  s.push(`<section id="gaming"><h2>Gaming: cache, clocks and core count</h2>`);
  if (x3d(a) || x3d(b)) {
    const xc = x3d(a) && x3d(b) ? null : x3d(a) ? A : B;
    s.push(p(xc ? `The ${esc(xc)} stacks extra L3 cache on the processor. AMD describes 3D V-Cache as a way to keep more game data close to the cores, and many games run faster on X3D chips than on otherwise similar Ryzen processors. The benefit depends on the game and is smallest when the graphics card is the limit.` : `Both chips use AMD 3D V-Cache, so the cache advantage that X3D processors hold over standard Ryzen parts applies to each. The differences come from core count, clocks and architecture.`));
  } else {
    s.push(p(`Neither chip uses stacked cache, so gaming differences come from architecture, clocks and cache size. The ${ka >= kb ? A : B} boosts higher (${Math.max(ka, kb)} GHz vs ${Math.min(ka, kb)} GHz)${family(a) === family(b) ? ', which within the same architecture usually translates into a modest gaming lead' : ', but clock speed only compares well within the same architecture'}.`));
  }
  if (Math.min(ca, cb) <= 6) s.push(p(`Six fast cores remain capable for gaming, as TechSpot's comparison of six-core Ryzen generations shows, although background tasks such as streaming or voice chat use some of that headroom. ${Math.min(ca, cb) <= 4 ? 'Four-core chips are increasingly the bottleneck in recent games, especially in 1% low frame times.' : ''}`));
  s.push(p('At 1440p and 4K the graphics card usually limits frame rate first, so CPU differences show up most at 1080p with a fast GPU, in high-refresh competitive games, and in simulation-heavy titles.'));
  s.push('</section>');

  s.push(`<section id="productivity"><h2>Productivity and multitasking</h2>`);
  s.push(p(`For video encoding, 3D rendering, code compilation and other parallel work, thread count is the first thing to compare: ${ta} threads for the ${A} and ${tb} for the ${B}. ${hybrid(a) || hybrid(b) ? 'Intel processors from 12th generation onward mix performance and efficiency cores, so their core totals are not directly comparable with an AMD chip where every core is the same type.' : ''} ${(a.brand === 'Intel' && ca === ta && hybrid(a)) || (b.brand === 'Intel' && cb === tb && hybrid(b)) ? 'Core Ultra 200S chips have no Hyper-Threading, so threads equal cores.' : ''}`));
  s.push('</section>');

  s.push(`<section id="platform"><h2>Platform, memory and power</h2>`);
  s.push(p(`The ${A} uses ${socket(a)} with ${memory(a)}; the ${B} uses ${socket(b)} with ${memory(b)}. ${sameSocket ? 'On the same socket, check the motherboard maker’s CPU support list and update the BIOS before installing the newer chip.' : 'Budget for the motherboard and, where needed, new memory when comparing prices: the processor alone is not the full cost of the switch.'}`));
  if (wa && wb) s.push(p(`Rated TDP or base power is ${wa} W and ${wb} W. AMD's TDP and Intel's Processor Base Power are defined differently, and Intel K-series chips can draw well above base power under turbo, so plan cooling from the maker's full specification rather than this one number.`));
  s.push('</section>');

  const pickA = [], pickB = [];
  if (x3d(a) && !x3d(b)) pickA.push('gaming is the priority'); if (x3d(b) && !x3d(a)) pickB.push('gaming is the priority');
  if (ta > tb) pickA.push('you render, encode or compile often'); if (tb > ta) pickB.push('you render, encode or compile often');
  if (wa && wb && wa < wb) pickA.push('you want lower power and easier cooling'); if (wa && wb && wb < wa) pickB.push('you want lower power and easier cooling');
  if (a.year > b.year) pickA.push('you are building new and want the newer platform'); if (b.year > a.year) pickB.push('you are building new and want the newer platform');
  if (a.year < b.year) pickA.push('you already own a compatible motherboard or find it much cheaper'); if (b.year < a.year) pickB.push('you already own a compatible motherboard or find it much cheaper');
  if (!pickA.length) pickA.push('it costs less where you shop'); if (!pickB.length) pickB.push('it costs less where you shop');
  s.push(`<section id="verdict"><h2>Which one should you buy?</h2>`);
  s.push(ul([`<strong>Choose the ${esc(A)}</strong> if ${pickA.join('; or if ')}.`, `<strong>Choose the ${esc(B)}</strong> if ${pickB.join('; or if ')}.`]));
  s.push(p('Then confirm with independent reviews that tested both chips with the same graphics card, memory and settings, and compare the total platform price rather than the processor alone.'));
  s.push('</section>');

  const extra = [];
  if (x3d(a) || x3d(b)) extra.push(VCACHE);
  for (const c of [a, b]) { const ps = platformSource(c); if (ps) extra.push(ps); }
  if (/AM4/.test(socket(a)) || /AM4/.test(socket(b))) extra.push(AMD_BIOS);
  if (Math.min(ca, cb) <= 6) extra.push(SIXCORE);
  const src = L.sources([[`${a.brand} ${A} specifications`, a.source], [`${b.brand} ${B} specifications`, b.source], ...extra]);
  const body = [
    `<p class="lead">${esc(lead.join(' '))}</p>`,
    L.contents([['gaming', 'Gaming'], ['productivity', 'Productivity'], ['platform', 'Platform'], ['verdict', 'Verdict']]),
    table(`${A} vs ${B} specifications`, ['Specification', A, B, 'Difference'], rows(a, b)),
    figure, ...s,
    L.trySection([['/learn/' + a.id + '.html', `${A} specifications`], ['/learn/' + b.id + '.html', `${B} specifications`], ['/compare/', 'Compare any two processors'], ['/blog/choose-a-motherboard-for-your-cpu/', 'Choose a motherboard for your CPU'], ['/blog/cpu-or-gpu-upgrade-for-gaming/', 'CPU or GPU upgrade for gaming?'], ['/builder/', 'Check a full build for compatibility'], ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'CPU head-to-head comparisons', body, sources: src.map(([, u]) => u), keys: [a.id, b.id], kind: 'cpu' };
}

const PAIRS = `9800x3d:ultra9285k 9800x3d:i914900k 9800x3d:9700x 9800x3d:9950x3d 9800x3d:5800x3d 9800x3d:7700x 9800x3d:ultra7265k
7800x3d:i714700k 7800x3d:i913900k 7800x3d:5800x3d 7800x3d:7700x 7800x3d:ultra7265k 7800x3d:i914900k 7800x3d:5700x3d
9950x3d:9950x 9950x3d:ultra9285k 9950x3d:7950x3d 9950x:i914900k 9950x:7950x 9950x:ultra9285k 9900x:7900x 9900x:ultra7265k 9900x3d:9950x3d
9700x:7700x 9700x:ultra5245k 9700x:7700 9600x:7600x 9600x:i514600k 9600x:7600 7600x:i513600k 7600:5600x 7700:7700x 7500f:7600 7600:i514400f
5800x3d:5700x3d 5700x3d:5600x 5800x3d:5800x 5600:5600x 5600x:3600 5950x:5900x 5900x:5800x 3600:2600x 3700x:3600 5600g:5700g 8700g:8600g 8600g:5600g 5700x:5800x 5500:5600 5700x3d:i513600k 5800x3d:i713700k
ultra9285k:i914900k ultra5245k:i514600k i914900k:i913900k i714700k:i713700k i514600k:i513600k i514400f:i512400f i512400f:5600 i312100f:i313100f
i912900k:i913900k i712700k:5800x3d i512600k:5600x i99900k:i910900k i78700k:i99900k i77700k:i78700k i710700k:5800x i510400f:3600
i74790k:i77700k i72600k:i74790k fx8350:i74790k 7950x3d:7950x 7900x3d:7800x3d i913900k:7950x i714700k:i713700k 1600:3600 i76700k:i77700k 3600:i510400f`;
const SKIP = new Set(['7800x3d:9800x3d', 'i714700k:9700x', 'i514600k:i714700k', 'i714700k:ultra7265k', '7600:7700']);

function pairs(cpus) {
  const byId = new Map(cpus.map(c => [c.id, c]));
  const skip = new Set([...SKIP].map(k => k.split(':').sort().join(':')));
  const seen = new Set();
  const out = [];
  for (const token of PAIRS.split(/\s+/).filter(Boolean)) {
    const [x, y] = token.split(':');
    const key = [x, y].sort().join(':');
    if (seen.has(key) || skip.has(key)) continue;
    const a = byId.get(x), b = byId.get(y);
    if (!a || !b) throw new Error('Unknown CPU in pair ' + token);
    seen.add(key);
    out.push([a, b]);
  }
  return out;
}

module.exports = { article, pairs, short, socket, memory, family, x3d, hybrid, VCACHE, AM5, AM4, SOCKETS, AMD_BIOS };
