'use strict';
// "What graphics card is equivalent to <console>?" guides. Compares a console's
// published FP32 throughput only with PC cards from the same AMD GPU family,
// where shader arithmetic is like-for-like, and says so plainly.
const L = require('./lib.cjs');
const G = require('./gpu.cjs');
const { esc, num, p, ul, table, pick } = L;

const FAMILY = {
  'RDNA 2': { match: a => a === 'RDNA 2', label: 'RDNA 2' },
  GCN: { match: a => /Polaris|Vega/.test(a), label: 'GCN (Polaris and Vega)' },
};

const HUBS = [
  { id: 'ps5', slug: 'what-graphics-card-is-equivalent-to-ps5', name: 'PS5', fam: 'RDNA 2' },
  { id: 'seriesx', slug: 'what-graphics-card-is-equivalent-to-xbox-series-x', name: 'Xbox Series X', fam: 'RDNA 2' },
  { id: 'seriess', slug: 'what-graphics-card-is-equivalent-to-xbox-series-s', name: 'Xbox Series S', fam: 'RDNA 2' },
  { id: 'deckoled', slug: 'what-graphics-card-is-equivalent-to-steam-deck', name: 'Steam Deck', fam: 'RDNA 2' },
  { id: 'xboxonex', slug: 'what-graphics-card-is-equivalent-to-xbox-one-x', name: 'Xbox One X', fam: 'GCN' },
  { id: 'ps4pro', slug: 'what-graphics-card-is-equivalent-to-ps4-pro', name: 'PS4 Pro', fam: 'GCN' },
  { id: 'ps4', slug: 'what-graphics-card-is-equivalent-to-ps4', name: 'PS4', fam: 'GCN' },
];

function article(hub, device, gpus, ctx) {
  const N = hub.name;
  const fam = FAMILY[hub.fam];
  const tf = device.specs['GPU FP32'];
  const list = gpus.filter(g => fam.match(g.architecture) && G.tflops(g)).map(g => ({ g, tf: G.tflops(g) }))
    .sort((a, b) => Math.abs(a.tf - tf) - Math.abs(b.tf - tf)).slice(0, 6).sort((a, b) => a.tf - b.tf);
  const closest = [...list].sort((a, b) => Math.abs(a.tf - tf) - Math.abs(b.tf - tf))[0];
  const above = list.filter(x => x.tf >= tf).sort((a, b) => a.tf - b.tf)[0];
  const slug = hub.slug;
  const title = pick(slug, [`What Graphics Card Is Equivalent to the ${N}?`, `${N} vs PC: Which GPU Matches the ${N}?`, `Which PC Graphics Card Matches the ${N}?`]);
  const description = `The ${N} GPU is rated at ${num(tf, 2)} TFLOPS (${hub.fam}). The closest same-family PC card by that measure is the ${G.short(closest.g)} (${num(closest.tf, 1)} TFLOPS). Here is why that is only a starting point.`;

  const lead = `The ${N}'s graphics processor is rated at ${num(tf, 2)} TFLOPS of FP32 compute and uses AMD's ${hub.fam} architecture. Compare it only with PC cards of the same family, where TFLOPS figures mean the same thing. On that basis the nearest match in our catalog is the ${G.short(closest.g)}, at ${num(closest.tf, 1)} TFLOPS by our arithmetic.${above && above !== closest ? ` The ${G.short(above.g)} is the nearest card at or above the ${N}.` : ''} A spec match is not a performance match, though, and the sections below explain why.`;

  const rows = [[N + ' (console)', num(tf, 2) + ' TFLOPS', device.specs.Memory ? num(device.specs.Memory) + ' GB shared' : '—', device.specs['Memory bandwidth'] ? num(device.specs['Memory bandwidth']) + ' GB/s' : 'See notes', String(device.year)],
    ...list.map(({ g, tf: t }) => [G.short(g), num(t, 1) + ' TFLOPS', num(g.specs.Memory, 1) + ' GB dedicated', num(g.specs['Memory bandwidth']) + ' GB/s', String(g.year)])];
  const tbl = table(`${N} compared with ${fam.label} PC graphics cards`, ['Device', 'FP32 compute', 'Graphics memory', 'Memory bandwidth', 'Year'], rows);
  const figure = L.rankBars('eq-' + slug, `${N} FP32 compute compared with ${fam.label} PC cards`, `${N} ${tf} TFLOPS; ${list.map(x => G.short(x.g) + ' ' + num(x.tf, 1)).join('; ')}.`,
    [{ label: N + ' (console)', value: tf }, ...list.map(x => ({ label: G.short(x.g), value: x.tf }))], 'TFLOPS',
    `Console figure is the manufacturer's published FP32 rating. PC figures are our arithmetic: shader units × 2 × boost clock, from AMD specifications.`, 1);

  const s = [];
  s.push('<section id="why-family"><h2>Why we only compare with the same GPU family</h2>');
  s.push(p(`TFLOPS is shader count multiplied by clock speed. It only says something useful when the shaders do the same work per clock, which is true within one architecture and not across them. ${hub.fam === 'GCN' ? 'A' : 'An'} ${hub.fam} figure next to an NVIDIA or Intel figure would mislead, so this guide leaves those cards out. To compare the ${esc(N)} with an NVIDIA or Intel card, look for reviews that test a game on both the console and the PC card at matched settings.`));
  if (hub.fam === 'GCN') s.push(p(`One extra caution: the ${esc(N)} uses an earlier revision of AMD's GCN architecture than the Polaris and Vega desktop cards listed here. They are close relatives rather than identical designs, so treat the match as approximate.`));
  s.push('</section>');

  s.push('<section id="caveats"><h2>Why a console often punches above its spec</h2>');
  const notes = [
    `<strong>One fixed target.</strong> Developers tune every ${esc(N)} release for exactly this hardware, while PC versions have to run on thousands of combinations.`,
    `<strong>Shared memory.</strong> The ${esc(N)}'s ${device.specs.Memory ? num(device.specs.Memory) + ' GB' : 'memory'} is shared between CPU and GPU, so the graphics budget is smaller than the headline number. A PC card's VRAM is dedicated to graphics.`,
    `<strong>Dynamic resolution and upscaling.</strong> Console games often lower resolution on the fly and upscale the image. PC benchmarks usually run at a fixed resolution.`,
  ];
  if (device.note) notes.push(`<strong>Manufacturer note:</strong> ${esc(device.note)}`);
  s.push(ul(notes));
  s.push('</section>');

  s.push('<section id="build"><h2>Building a PC that matches it</h2>');
  s.push(p(`The graphics card is only one part. The ${esc(N)} pairs its GPU with ${device.specs['CPU cores'] ? device.specs['CPU cores'] + ' CPU cores' : 'a multi-core CPU'}${device.specs['Sequential read'] ? ` and a ${num(device.specs['Sequential read'])} MB/s SSD` : ''}. A PC that matches it in practice needs a comparable modern CPU, 16 GB or more of system RAM on top of the graphics card's own memory, and an NVMe SSD for games built around fast storage.`));
  s.push(p(`If the goal is "at least console-level graphics", aim a little above the closest card, since PC ports carry more overhead. Newer cards also add features this generation lacks, such as better ray tracing and machine-learning upscaling.`));
  s.push('</section>');

  const src = L.sources([[`${device.brand} ${device.name} specifications`, device.source], ...list.map(({ g }) => [`AMD ${G.short(g)} specifications`, g.source])]);
  const body = [
    `<p class="lead">${esc(lead)}</p>`,
    L.contents([['why-family', 'Method'], ['caveats', 'Console advantages'], ['build', 'Matching PC']]),
    tbl,
    figure,
    ...s,
    L.trySection([['/learn/' + device.id + '.html', `${device.name} specifications`], ...list.slice(0, 3).map(({ g }) => ['/learn/' + g.id + '.html', `${G.short(g)} specifications`]), ['/builder/', 'Plan a PC in the builder'], ['/compare/', 'Compare graphics cards'], ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'Console graphics compared with PC cards', body, sources: src.map(([, u]) => u), keys: [device.id, ...list.map(({ g }) => g.id)], kind: 'device-gpu' };
}

function articles(records, ctx) {
  const gpus = records.filter(r => r.cat === 'gpu');
  return HUBS.map(hub => {
    const device = records.find(r => r.id === hub.id);
    if (!device || !device.specs['GPU FP32']) throw new Error('Missing console GPU data for ' + hub.id);
    return article(hub, device, gpus, ctx);
  });
}

module.exports = { articles };
