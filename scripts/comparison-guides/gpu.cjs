'use strict';
const L = require('./lib.cjs');
const { esc, num, pct, pctText, p, ul, table, link, pick } = L;

const DLSS = ['NVIDIA DLSS 4 feature and GPU generation announcement', 'https://www.nvidia.com/en-us/geforce/news/dlss4-multi-frame-generation-ai-innovations/'];
const FSR = ['AMD FidelityFX Super Resolution overview', 'https://www.amd.com/en/products/graphics/technologies/fidelityfx/super-resolution.html'];
const REBAR = ['Intel Arc desktop setup and Resizable BAR guidance', 'https://www.intel.com/content/www/us/en/support/articles/000091128/graphics/intel-arc-discrete-graphics-family.html'];
const LEGACY = ['NVIDIA Maxwell, Pascal and Volta product list', 'https://nvidia.custhelp.com/app/answers/detail/a_id/5678'];
const VRAM_TEST = ['TechSpot matched 8 GB and 16 GB RTX 5060 Ti tests', 'https://www.techspot.com/review/3004-nvidia-rtx-5060-ti-pcie-benchmark/'];

const short = gpu => gpu.name.replace(/^GeForce /, '').replace(/^Radeon /, '').replace(/^Arc /, 'Arc ');
const vendor = gpu => gpu.brand === 'NVIDIA' ? 'NVIDIA' : /Arc/.test(gpu.name) ? 'Intel' : 'AMD';

function features(gpu) {
  const a = gpu.architecture;
  const gtx = /GTX|GT 1030|TITAN X|TITAN V|TITAN Xp/.test(gpu.name);
  if (a === 'Blackwell') return { rt: 'Hardware ray tracing (RT cores)', up: 'DLSS Super Resolution', fg: 'DLSS Multi Frame Generation and Frame Generation', src: [DLSS] };
  if (a === 'Ada Lovelace') return { rt: 'Hardware ray tracing (RT cores)', up: 'DLSS Super Resolution', fg: 'DLSS Frame Generation (not Multi Frame Generation)', src: [DLSS] };
  if (a === 'Ampere' || (a === 'Turing' && !gtx)) return { rt: 'Hardware ray tracing (RT cores)', up: 'DLSS Super Resolution', fg: 'No DLSS Frame Generation; FSR frame generation in supported games', src: [DLSS] };
  if (a === 'Turing') return { rt: 'No RT cores', up: 'No DLSS; FSR or XeSS in supported games', fg: 'No DLSS Frame Generation', src: [DLSS] };
  if (/Pascal|Maxwell|Volta/.test(a)) return { rt: 'No RT cores', up: 'No DLSS; FSR in supported games', fg: 'No DLSS Frame Generation', src: [DLSS, LEGACY], legacy: true };
  if (/Kepler|Fermi/.test(a)) return { rt: 'No RT cores', up: 'No DLSS', fg: 'None', src: [DLSS], legacy: true, old: true };
  if (a === 'RDNA 4') return { rt: 'Hardware ray tracing (Ray Accelerators)', up: 'FSR 4 machine-learning upscaling (RX 9000 series)', fg: 'FSR frame generation in supported games', src: [FSR] };
  if (a === 'RDNA 3' || a === 'RDNA 2') return { rt: 'Hardware ray tracing (Ray Accelerators)', up: 'FSR 3.x class upscaling; check AMD for FSR 4 support', fg: 'FSR frame generation in supported games', src: [FSR] };
  if (/Xe/.test(a)) return { rt: 'Hardware ray tracing units', up: 'XeSS with XMX acceleration', fg: /Xe2/.test(a) ? 'XeSS Frame Generation in supported games' : 'FSR frame generation in supported games', src: [REBAR], rebar: true };
  return { rt: 'No hardware ray tracing', up: 'FSR in supported games', fg: 'None in hardware', src: [FSR], old: true };
}

const tflops = gpu => gpu.specs['Shader units'] && gpu.specs['Boost clock'] ? (gpu.specs['Shader units'] * 2 * gpu.specs['Boost clock']) / 1000 : null;

function specRows(a, b) {
  const rows = [];
  const add = (label, key, unit, digits = 0, lowerBetter = false) => {
    const x = a.specs[key], y = b.specs[key];
    if (x == null || y == null) return;
    const d = x === y ? 'Same' : `${short(a)}: ${pctText(x, y)}`;
    rows.push([label, num(x, digits) + ' ' + unit, num(y, digits) + ' ' + unit, d]);
  };
  rows.push(['Architecture', a.architecture, b.architecture, a.architecture === b.architecture ? 'Same generation' : 'Different generations']);
  rows.push(['Release year', String(a.year), String(b.year), a.year === b.year ? 'Same year' : Math.abs(a.year - b.year) + (Math.abs(a.year - b.year) === 1 ? ' year apart' : ' years apart')]);
  add('Video memory', 'Memory', 'GB', 1);
  add('Memory bandwidth', 'Memory bandwidth', 'GB/s', 1);
  if (a.architecture === b.architecture) add('Shader units', 'Shader units', '');
  else if (a.specs['Shader units'] && b.specs['Shader units']) rows.push(['Shader units', num(a.specs['Shader units']), num(b.specs['Shader units']), 'Not comparable across architectures']);
  add('Boost clock', 'Boost clock', 'GHz', 2);
  add('Board power', 'Board power', 'W');
  return rows;
}

function article(a, b, ctx) {
  const A = short(a), B = short(b);
  const slug = L.slugify(A) + '-vs-' + L.slugify(B);
  const fa = features(a), fb = features(b);
  const va = a.specs.Memory, vb = b.specs.Memory;
  const ba = a.specs['Memory bandwidth'], bb = b.specs['Memory bandwidth'];
  const pa = a.specs['Board power'], pb = b.specs['Board power'];
  const sameArch = a.architecture === b.architecture;
  const gap = Math.abs(a.year - b.year);
  const upgrade = gap >= 4;
  const [older, newer] = a.year <= b.year ? [a, b] : [b, a];
  const title = upgrade
    ? `${short(older)} vs ${short(newer)}: Is the Upgrade Worth It? Specs Compared`
    : pick(slug, [`${A} vs ${B}: Specs, VRAM and Power Compared`, `${A} vs ${B}: Which Graphics Card Should You Buy?`, `${A} vs ${B}: Graphics Card Comparison`]);
  const description = `${A} vs ${B} compared: ${num(va, 1)} GB vs ${num(vb, 1)} GB VRAM, ${num(ba)} vs ${num(bb)} GB/s bandwidth${pa && pb ? `, ${pa} W vs ${pb} W board power` : ''}, plus features and who should buy each.`;

  const lead = [];
  const vramLine = va === vb ? `Both cards carry ${num(va, 1)} GB of video memory` : `The ${va > vb ? A : B} has more video memory (${num(Math.max(va, vb), 1)} GB vs ${num(Math.min(va, vb), 1)} GB)`;
  const bwWinner = ba >= bb ? A : B;
  const bwLine = ba === bb ? 'memory bandwidth is identical' : (va !== vb && bwWinner === (va > vb ? A : B)) ? `${pctText(Math.max(ba, bb), Math.min(ba, bb))} memory bandwidth` : `the ${bwWinner} has ${pctText(Math.max(ba, bb), Math.min(ba, bb))} memory bandwidth`;
  lead.push(`${vramLine}, and ${bwLine}.`);
  if (pa && pb) lead.push(pa === pb ? `They share a ${pa} W rated board power.` : `The ${pa < pb ? A : B} is rated for ${Math.abs(pa - pb)} W less board power (${Math.min(pa, pb)} W vs ${Math.max(pa, pb)} W).`);
  if (upgrade) lead.push(`The ${short(newer)} arrived ${gap} years after the ${short(older)}, so the comparison is as much about features and driver support as raw specifications.`);
  lead.push('Spec sheets describe hardware, not frame rates: use matched benchmarks for the games you play before deciding.');

  const metrics = [
    { label: 'Video memory', unit: 'GB', values: [va, vb], digits: 1 },
    { label: 'Memory bandwidth', unit: 'GB/s', values: [ba, bb] },
  ];
  if (pa && pb) metrics.push({ label: 'Board power', unit: 'W', values: [pa, pb] });
  if (sameArch && a.specs['Shader units'] && b.specs['Shader units']) metrics.push({ label: 'Shader units', unit: '', values: [a.specs['Shader units'], b.specs['Shader units']] });
  const figure = L.pairBars('gpu-' + slug, `${A} and ${B} key specifications`, `${A}: ${va} GB, ${ba} GB/s${pa ? ', ' + pa + ' W' : ''}. ${B}: ${vb} GB, ${bb} GB/s${pb ? ', ' + pb + ' W' : ''}.`, [A, B], metrics, 'Manufacturer specifications from our catalog. Longer bars are larger numbers, which is better for memory and worse for power draw.');

  const s = [];
  s.push(`<section id="memory"><h2>Video memory: capacity and bandwidth</h2>`);
  if (va !== vb) {
    const big = va > vb ? A : B, small = va > vb ? B : A, lo = Math.min(va, vb);
    s.push(p(`Capacity decides how much texture, geometry and frame data fits on the card before the game has to fall back to slower system memory. The ${big} has ${num(Math.abs(va - vb), 1)} GB more, which matters most at higher resolutions, with high-resolution texture packs, and for local AI models whose weights must fit in VRAM.`));
    if (lo <= 8) s.push(p(`With ${num(lo, 1)} GB, the ${small} is the card more likely to need lower texture settings in demanding recent games. TechSpot's matched tests of the 8 GB and 16 GB RTX 5060 Ti show how the same GPU can behave differently once a game exceeds its memory budget, which is a useful model for reading reviews of any card with limited VRAM.`));
  } else {
    s.push(p(`Capacity is a tie at ${num(va, 1)} GB, so neither card has an advantage in how much a game can keep on the GPU. Bandwidth then becomes the memory difference to watch.`));
  }
  s.push(p(`Bandwidth is how fast the GPU can read and write that memory: ${num(ba)} GB/s for the ${A} and ${num(bb)} GB/s for the ${B}. ${sameArch ? 'Because both cards use the same architecture, the bandwidth gap is a reasonable hint at how they scale at higher resolutions.' : 'Across different architectures, large on-die caches can offset raw bandwidth, so treat this number as one input rather than a verdict.'}`));
  s.push('</section>');

  s.push(`<section id="compute"><h2>Shaders and clocks</h2>`);
  const ta = tflops(a), tb = tflops(b);
  if (sameArch && ta && tb) {
    s.push(p(`The ${A} and ${B} share the ${esc(a.architecture)} architecture, so shader count multiplied by boost clock is a fair first estimate of raw compute. On that basis the ${ta >= tb ? A : B} has ${pctText(Math.max(ta, tb), Math.min(ta, tb))} theoretical shader throughput (${num(Math.max(ta, tb), 1)} vs ${num(Math.min(ta, tb), 1)} TFLOPS FP32 by our arithmetic). Real games rarely scale perfectly with this figure because memory, cache and power limits also apply.`));
  } else {
    s.push(p(`The ${A} uses ${esc(a.architecture)} and the ${B} uses ${esc(b.architecture)}. Shader units are counted differently from one architecture to another and do different amounts of work per clock, so comparing ${num(a.specs['Shader units'] || 0)} with ${num(b.specs['Shader units'] || 0)} directly would be misleading. Independent game benchmarks are the right tool for cross-architecture performance.`));
  }
  s.push('</section>');

  if (pa && pb) {
    const delta = Math.abs(pa - pb);
    const kwh = (delta * 4 * 365) / 1000;
    s.push(`<section id="power"><h2>Power, heat and your power supply</h2>`);
    s.push(p(`Rated board power is ${pa} W for the ${A} and ${pb} W for the ${B}. ${delta === 0 ? 'Identical ratings mean similar cooling and power-supply planning for both.' : `As a worked example, if the full ${delta} W difference applied for four hours of gaming a day, it would add up to about ${num(kwh)} kWh a year, or roughly $${num(kwh * 0.15)} at an assumed $0.15 per kWh. Real draw varies with the game, frame-rate cap and board model.`}`));
    s.push(p(`Check the specific board's recommended power supply and power connectors rather than the reference figure alone: factory-overclocked models can draw more, and some cards use 8-pin connectors while others use the 12V-2x6 connector. ${Math.max(pa, pb) >= 300 ? 'At 300 W and above, a quality power supply with headroom and good case airflow are part of the purchase.' : 'Below 300 W, most quality mid-range power supplies are comfortable, but confirm the connector count.'}`));
    s.push('</section>');
  }

  s.push(`<section id="features"><h2>Features: ray tracing, upscaling and frame generation</h2>`);
  s.push(table(`${A} vs ${B} feature support`, ['Feature', A, B], [['Ray tracing', fa.rt, fb.rt], ['Upscaling', fa.up, fb.up], ['Frame generation', fa.fg, fb.fg]]));
  const notes = [];
  if (fa.legacy || fb.legacy) notes.push(`NVIDIA lists Maxwell, Pascal and Volta GPUs as a separate legacy group in its driver support notes. For a ${fa.legacy ? A : B}, check what driver branch still covers the card before relying on it for new releases.`);
  if (fa.rebar || fb.rebar) notes.push('Intel tells Arc owners to enable Resizable BAR for expected performance, which requires a supporting motherboard and firmware. On an older PC, confirm that option exists before choosing an Arc card.');
  if (a.brand !== b.brand) notes.push('Game support differs by vendor: DLSS needs an NVIDIA RTX card, while FSR runs on most modern GPUs. If a favourite game only offers one upscaler, that can matter as much as a spec difference.');
  for (const n of notes) s.push(p(n));
  s.push('</section>');

  const pickA = [], pickB = [];
  const reason = (list, cond, text) => { if (cond) list.push(text); };
  reason(pickA, va > vb, 'you want more VRAM for high texture settings, higher resolutions or local AI models');
  reason(pickB, vb > va, 'you want more VRAM for high texture settings, higher resolutions or local AI models');
  reason(pickA, ba > bb * 1.1, 'you play at 1440p or 4K, where extra memory bandwidth tends to matter more');
  reason(pickB, bb > ba * 1.1, 'you play at 1440p or 4K, where extra memory bandwidth tends to matter more');
  reason(pickA, pa && pb && pa < pb - 15, 'you have a small case, a modest power supply or care about heat and noise');
  reason(pickB, pa && pb && pb < pa - 15, 'you have a small case, a modest power supply or care about heat and noise');
  reason(pickA, a.year > b.year, `you want the newer architecture and features such as ${fa.fg.split(/[;(]/)[0].trim()}`);
  reason(pickB, b.year > a.year, `you want the newer architecture and features such as ${fb.fg.split(/[;(]/)[0].trim()}`);
  reason(pickA, a.year < b.year, 'you find it used or discounted for clearly less money and the feature gap does not matter to you');
  reason(pickB, b.year < a.year, 'you find it used or discounted for clearly less money and the feature gap does not matter to you');
  reason(pickA, a.brand === 'NVIDIA' && b.brand !== 'NVIDIA', 'your games support DLSS or you use CUDA-based creative or AI software');
  reason(pickB, b.brand === 'NVIDIA' && a.brand !== 'NVIDIA', 'your games support DLSS or you use CUDA-based creative or AI software');
  if (!pickA.length) pickA.push('it is the cheaper of the two where you shop, since the specifications are very close');
  if (!pickB.length) pickB.push('it is the cheaper of the two where you shop, since the specifications are very close');
  s.push(`<section id="verdict"><h2>Which one should you buy?</h2>`);
  s.push(ul([`<strong>Choose the ${esc(A)}</strong> if ${pickA.join('; or if ')}.`, `<strong>Choose the ${esc(B)}</strong> if ${pickB.join('; or if ')}.`]));
  s.push(p(`Price decides most real purchases. Compare the cost per frame in two or three games you actually play, at your resolution, using reviews that tested both cards with the same CPU, driver and settings. ${upgrade ? `If you already own the ${short(older)}, also check that your power supply, case length and CPU are ready for the ${short(newer)}; an old CPU can hold back a much newer graphics card.` : ''}`));
  s.push('</section>');

  const src = L.sources([[`${a.brand} ${short(a)} specifications`, a.source], [`${b.brand} ${short(b)} specifications`, b.source], ...fa.src, ...fb.src, ...(Math.min(va, vb) <= 8 && va !== vb ? [VRAM_TEST] : [])]);
  const body = [
    `<p class="lead">${esc(lead.join(' '))}</p>`,
    L.contents([['memory', 'VRAM'], ['compute', 'Shaders and clocks'], ...(pa && pb ? [['power', 'Power']] : []), ['features', 'Features'], ['verdict', 'Verdict']]),
    table(`${A} vs ${B} specifications`, ['Specification', A, B, 'Difference'], specRows(a, b)),
    figure,
    ...s,
    L.trySection([['/learn/' + a.id + '.html', `${A} specifications and photos`], ['/learn/' + b.id + '.html', `${B} specifications and photos`], ['/compare/', 'Compare any two graphics cards'], ['/blog/read-hardware-benchmarks-test-conditions/', 'How to read hardware benchmarks'], ['/blog/will-a-graphics-card-fit-my-case/', 'Will a graphics card fit my case?'], ['/tools/pc-electricity-cost/', 'Estimate PC electricity cost'], ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'GPU head-to-head comparisons', body, sources: src.map(([, u]) => u), keys: [a.id, b.id], kind: 'gpu' };
}

// Pairs: competitors, generational upgrades and common used-market questions.
const PAIRS = `rtx5080:rx9070xt rtx5080:rtx4090 rtx5080:rtx4070tis rtx5080:rtx5070ti rtx5080:rtx3080 rtx5080:rtx4080
rtx5070ti:rtx4070tis rtx5070ti:rtx4080 rtx5070ti:rx7900xt rtx5070ti:rx9070 rtx5070ti:rtx5070 rtx5070ti:rtx3080
rtx5070:rx9070xt rtx5070:rtx4070 rtx5070:rx7800xt rtx5070:rtx3070 rtx5070:rx9070gre rtx5070:rtx4070tis rtx5070:rtx3080 rtx5070:rx7900gre rtx5070:rtx2070s
rtx5060ti16:rx9060xt16 rtx5060ti16:rtx4060ti16 rtx5060ti16:rtx4060ti rtx5060ti16:rtx3060ti rtx5060ti16:rx7600xt rtx5060ti16:rtx5060 rtx5060ti16:rx7700xt rtx5060ti16:arcb580 rtx5060ti16:rtx3070 rtx5060ti16:rtx3060
rtx5060:rtx4060 rtx5060:rx9060xt16 rtx5060:rtx3060 rtx5060:rx7600 rtx5060:rtx5050 rtx5060:arcb570 rtx5060:rtx2060 rtx5060:gtx1660s rtx5060:gtx1060 rtx5060:gtx1070
rtx5050:rtx3050 rtx5050:rtx4060 rtx5050:arcb570 rtx5050:rx7600 rtx5050:gtx1650
rx9070xt:rx9070 rx9070xt:rx7900xt rx9070xt:rx7800xt rx9070xt:rtx4070tis rx9070xt:rx7900gre rx9070xt:rx6800xt rx9070xt:rtx4080 rx9070xt:rtx5080
rx9070:rtx5060ti16 rx9070:rx7800xt rx9070:rtx4070s rx9070:rx9070gre rx9070:rx7900gre
rx9070gre:rx7800xt rx9070gre:rtx4070 rx9070gre:rx7700xt
rx9060xt16:rx7600xt rx9060xt16:rtx4060ti16 rx9060xt16:arcb580 rx9060xt16:rx6700xt rx9060xt16:rtx3060 rx9060xt16:rtx4060
rtx4090:rtx3090ti rtx4090:rtx4080 rtx4080:rx7900xt rtx4080:rtx3080 rtx4080:rtx3090 rtx4070tis:rx7900xt rtx4070tis:rtx4070ti rtx4070ti:rx7900xt rtx4070ti:rtx3080ti
rtx4070s:rx7800xt rtx4070s:rtx4070 rtx4070s:rx7900gre rtx4070s:rtx3080 rtx4070:rtx3070 rtx4070:rtx3080 rtx4070:rx6800 rtx4070:rx7700xt rtx4070:rtx3060ti
rtx4060ti:rx7700xt rtx4060ti:rtx3060ti rtx4060ti:rtx3070 rtx4060ti16:rtx4060ti rtx4060ti:rx7600xt rtx4060ti:rtx4060
rtx4060:rx7600 rtx4060:arcb580 rtx4060:rx6600 rtx4060:rtx3060ti rtx4060:rtx2060 rtx4060:gtx1660s rtx4060:gtx1080ti rtx4060:gtx1060
rx7800xt:rx6800xt rx7800xt:rx7700xt rx7800xt:rx7900gre rx7700xt:rx6700xt rx7700xt:rtx3060ti rx7600:rx6600 rx7600:rtx3060 rx7600xt:rx7600 rx7900xt:rx6950xt rx7900gre:rtx4070 rx7900xt:rx7900gre
rtx3090:rtx3080 rtx3090:rx6900xt rtx3080:rx6800xt rtx3080:rtx3080ti rtx308012:rtx3080 rtx3070:rx6800 rtx3070:rtx3060ti rtx3070ti:rtx3070 rtx3070:rx6700xt rtx3060ti:rx6700xt
rtx3060:rx6600xt rtx3060:rx6600 rtx3060:rtx2060 rtx3060:rtx3050 rtx3050:rx6600 rtx3050:gtx1660s rx6800xt:rx6800 rx6950xt:rx6900xt rx6700xt:rx6750xt rx6650xt:rx6600xt rx6600:arca750 rx6500xt:gtx1650
arcb580:arca770 arcb580:rx7600 arcb580:rtx3060 arcb570:arcb580 arca770:rtx3060 arca750:rtx3050 arca380:gtx1650 arca750:rx6600xt
rtx2080ti:rtx3070 rtx2080ti:gtx1080ti rtx2070s:rtx2070 rtx2060s:rtx2060 rtx2060:gtx1660ti gtx1660s:gtx1660ti gtx1660s:gtx1060 gtx1080ti:rtx3060 gtx1080ti:gtx1080
gtx1080:gtx1070 gtx1070:gtx1060 gtx1070ti:gtx1080 gtx1060:rx580 gtx1050ti:gtx1650 rx580:rx570 rx5700xt:rtx2070s rx5700xt:rx6700xt rx5700:rx5700xt rx5600xt:gtx1660s
veg64:gtx1080 vega56:gtx1070 gtx970:gtx1060 gtx980ti:gtx1070 rx480:gtx1060 rx6600:gtx1080 rtx3060:gtx1070 rx580:rx6600 rtx2080s:rtx3070 rx5700xt:rtx3060`;

// Pairs already covered by published articles or comparison pages.
const SKIP = new Set(['rtx5090:rtx4090', 'rtx5070ti:rx9070xt', 'rtx4070s:rtx5070', 'rtx5080:rtx4080s', 'rtx4070:rx7800xt', 'arcb580:rtx5060', 'rtx3090:rtx4090', 'rtx3060:rtx4060', 'rtx5060ti16:rtx5070', 'rtx5070:rx9070', 'rx9070:rx9070xt', 'gtx1060:gtx10603']);

function pairs(gpus) {
  const byId = new Map(gpus.map(g => [g.id, g]));
  const seen = new Set();
  const out = [];
  for (const token of PAIRS.split(/\s+/).filter(Boolean)) {
    const [x, y] = token.split(':');
    const key = [x, y].sort().join(':');
    if (seen.has(key) || [...SKIP].some(k => k.split(':').sort().join(':') === key)) continue;
    const a = byId.get(x), b = byId.get(y);
    if (!a || !b) throw new Error('Unknown GPU in pair ' + token);
    seen.add(key);
    out.push([a, b]);
  }
  return out;
}

module.exports = { article, pairs, short, features, tflops, DLSS, FSR, REBAR, LEGACY, VRAM_TEST, vendor };
