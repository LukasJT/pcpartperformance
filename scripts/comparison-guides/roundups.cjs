'use strict';
const L = require('./lib.cjs');
const G = require('./gpu.cjs');
const C = require('./cpu.cjs');
const P = require('./phone.cjs');
const { esc, num, p, ul, table } = L;

function make({ slug, title, description, group, lead, sections, figure, tbl, links, src, keys = [], kind }) {
  const body = [
    `<p class="lead">${esc(lead)}</p>`,
    tbl, figure,
    ...sections.map(([id, h, paras]) => `<section id="${id}"><h2>${esc(h)}</h2>${paras.join('')}</section>`),
    L.trySection(links),
    L.sourceSection(src),
  ].filter(Boolean).join('\n');
  return { slug, title, description, group, body, sources: src.map(([, u]) => u), keys, kind };
}

const gpuSrc = list => L.sources(list.map(g => [`${g.brand} ${G.short(g)} specifications`, g.source]));
const cpuSrc = list => L.sources(list.map(c => [`${c.brand} ${C.short(c)} specifications`, c.source]));

function gpuTable(caption, list) {
  return table(caption, ['Graphics card', 'Year', 'VRAM', 'Bandwidth', 'Board power'], list.map(g => [G.short(g), String(g.year), num(g.specs.Memory, 1) + ' GB', num(g.specs['Memory bandwidth']) + ' GB/s', g.specs['Board power'] ? g.specs['Board power'] + ' W' : '—']));
}
function cpuTable(caption, list) {
  return table(caption, ['Processor', 'Cores / threads', 'Boost', 'L3 cache', 'TDP / base power', 'Socket'], list.map(c => [C.short(c), c.specs['CPU cores'] + ' / ' + c.specs['CPU threads'], num(c.specs['Boost clock'], 1) + ' GHz', num(c.specs['L3 cache']) + ' MB', c.specs['CPU TDP'] + ' W', C.socket(c)]));
}
const gpuLinks = list => list.slice(0, 6).map(g => ['/learn/' + g.id + '.html', G.short(g) + ' specifications']);

function gpuRoundups(gpus, ctx) {
  const by = id => gpus.find(g => g.id === id);
  const out = [];
  const lineup = (slug, title, name, ids, intro, extra = []) => {
    const list = ids.map(by).sort((x, y) => y.specs['Memory bandwidth'] - x.specs['Memory bandwidth']);
    const f = G.features(list[0]);
    const top = list[0], bottom = list[list.length - 1];
    const lead = `${intro} The ${name} line in our catalog runs from the ${G.short(bottom)} (${num(bottom.specs.Memory, 1)} GB, ${num(bottom.specs['Memory bandwidth'])} GB/s) to the ${G.short(top)} (${num(top.specs.Memory, 1)} GB, ${num(top.specs['Memory bandwidth'])} GB/s).`;
    out.push(make({
      slug, title, group: 'GPU lineups and upgrade paths', kind: 'gpu-lineup', keys: ids,
      description: `Every ${name} card compared side by side: VRAM, memory bandwidth and board power, with which model fits 1080p, 1440p and 4K buyers.`.slice(0, 180),
      lead, tbl: gpuTable(`${name} specifications`, list),
      figure: L.rankBars('lu-' + slug, `${name} memory bandwidth`, list.map(g => `${G.short(g)} ${g.specs['Memory bandwidth']} GB/s`).join(', '), list.map(g => ({ label: G.short(g), value: g.specs['Memory bandwidth'] })), 'GB/s', 'Memory bandwidth by model, from manufacturer specifications.'),
      sections: [
        ['features', 'Shared features', [p(`Every ${esc(name)} card supports the same core feature set: ${esc(f.rt.toLowerCase())}, ${esc(f.up)} and ${esc(f.fg.toLowerCase())}. The models differ in shader count, memory and power rather than in which technologies they support.`)]],
        ['tiers', 'How the lineup splits', [p(`Cards with ${num(Math.min(...list.map(g => g.specs.Memory)), 1)} GB of memory sit at the entry end and suit 1080p; the ${num(Math.max(...list.map(g => g.specs.Memory)), 1)} GB models at the top have the memory and bandwidth for 1440p and 4K with high texture settings. Board power climbs with performance, from ${Math.min(...list.map(g => g.specs['Board power'] || 999))} W to ${Math.max(...list.map(g => g.specs['Board power'] || 0))} W, so check your power supply before stepping up a tier.`), ...extra]],
        ['buy', 'Choosing within the lineup', [ul(['Start with your monitor resolution and refresh rate, then shortlist the two models that bracket your budget.', 'Read matched benchmarks for the games you play; the price gap between adjacent tiers often buys a larger performance gap at higher resolutions.', 'Check card length and power connectors for your case and power supply.'])]],
      ],
      links: [...gpuLinks(list), ['/hardware/graphics-cards/', 'Browse all graphics cards'], ['/compare/', 'Compare two cards'], ...ctx.related(slug)],
      src: L.sources([...gpuSrc(list), ...f.src]),
    }));
  };
  lineup('rtx-50-series-lineup-compared', 'RTX 50 Series Compared: Every GeForce RTX 5050 to 5090 Spec Side by Side', 'GeForce RTX 50 Series', ['rtx5050', 'rtx5060', 'rtx5060ti16', 'rtx5070', 'rtx5070ti', 'rtx5080', 'rtx5090'], 'NVIDIA’s Blackwell desktop cards are the only GeForce models with DLSS Multi Frame Generation.');
  lineup('rtx-40-series-lineup-compared', 'RTX 40 Series Compared: RTX 4060 to 4090 Specs and Which to Buy Used', 'GeForce RTX 40 Series', ['rtx4060', 'rtx4060ti', 'rtx4060ti16', 'rtx4070', 'rtx4070s', 'rtx4070ti', 'rtx4070tis', 'rtx4080', 'rtx4090'], 'The Ada Lovelace generation introduced DLSS Frame Generation and remains common on the used market.');
  lineup('rtx-30-series-lineup-compared', 'RTX 30 Series Compared: RTX 3050 to 3090 Ti Specs for Used Buyers', 'GeForce RTX 30 Series', ['rtx3050', 'rtx3060', 'rtx3060ti', 'rtx3070', 'rtx3070ti', 'rtx3080', 'rtx308012', 'rtx3080ti', 'rtx3090', 'rtx3090ti'], 'Ampere cards are popular second-hand buys; their memory configurations vary more than their names suggest.', [p('Note the two RTX 3080 versions: the 12 GB model has more memory and bandwidth than the original 10 GB card, so check the exact listing when buying used.')]);
  lineup('rtx-20-gtx-16-series-compared', 'RTX 20 and GTX 16 Series Compared: Turing Cards Spec by Spec', 'Turing (RTX 20 and GTX 16)', ['gtx1650', 'gtx1650s', 'gtx1660', 'gtx1660s', 'gtx1660ti', 'rtx2060', 'rtx2060s', 'rtx2070', 'rtx2070s', 'rtx2080', 'rtx2080s', 'rtx2080ti'], 'Turing split into RTX cards with RT and Tensor cores and cheaper GTX 16 cards without them.', [p('Important: the GTX 16 models lack RT cores and DLSS even though they share the Turing name. The feature summary above applies to the RTX 20 cards.')]);
  lineup('gtx-10-series-lineup-compared', 'GTX 10 Series Compared: GTX 1050 to 1080 Ti Specs and Driver Support', 'GeForce GTX 10 Series', ['gtx1050', 'gtx1050ti', 'gtx10603', 'gtx1060', 'gtx1070', 'gtx1070ti', 'gtx1080', 'gtx1080ti'], 'Pascal cards are now a legacy group in NVIDIA’s driver notes, which matters for new games.');
  lineup('radeon-rx-9000-series-lineup-compared', 'Radeon RX 9000 Series Compared: RX 9060 XT to RX 9070 XT Specs', 'Radeon RX 9000 Series', ['rx9060xt16', 'rx9070gre', 'rx9070', 'rx9070xt'], 'AMD’s RDNA 4 cards are the Radeon models AMD lists for FSR 4 machine-learning upscaling.');
  lineup('radeon-rx-7000-series-lineup-compared', 'Radeon RX 7000 Series Compared: RX 7600 to 7900 XT Specs', 'Radeon RX 7000 Series', ['rx7600', 'rx7600xt', 'rx7700xt', 'rx7800xt', 'rx7900gre', 'rx7900xt'], 'RDNA 3 cards offer generous memory for their price class, which keeps them relevant for 1440p.');
  lineup('radeon-rx-6000-series-lineup-compared', 'Radeon RX 6000 Series Compared: RX 6400 to 6950 XT Specs for Used Buyers', 'Radeon RX 6000 Series', ['rx6400', 'rx6500xt', 'rx6600', 'rx6600xt', 'rx6650xt', 'rx6700', 'rx6700xt', 'rx6750xt', 'rx6800', 'rx6800xt', 'rx6900xt', 'rx6950xt'], 'RDNA 2 introduced hardware ray tracing to Radeon and is widely available used.', [p('The RX 6400 and RX 6500 XT use a narrow PCIe x4 link and only 4 GB of memory, so they behave very differently from the rest of the lineup on older PCIe 3.0 systems.')]);
  lineup('intel-arc-lineup-compared', 'Intel Arc Graphics Cards Compared: A380, A580, A750, A770, B570 and B580', 'Intel Arc', ['arca380', 'arca580', 'arca750', 'arca770', 'arcb570', 'arcb580'], 'Intel’s Alchemist and Battlemage cards need Resizable BAR for their expected performance.');

  // Memory and power tiers.
  const modern = gpus.filter(g => g.year >= 2020 && g.specs['Board power']);
  const tier = (slug, title, filter, caption, lead, paras) => {
    const list = modern.filter(filter).sort((x, y) => y.specs['Memory bandwidth'] - x.specs['Memory bandwidth']);
    out.push(make({ slug, title, group: 'GPU lineups and upgrade paths', kind: 'gpu-tier', keys: list.map(g => g.id),
      description: lead.slice(0, 175), lead, tbl: gpuTable(caption, list),
      figure: L.rankBars('t-' + slug, caption, list.map(g => G.short(g)).join(', '), list.slice(0, 16).map(g => ({ label: G.short(g), value: g.specs['Memory bandwidth'] })), 'GB/s', 'Memory bandwidth, highest first (top 16 shown). Full list in the table.'),
      sections: paras, links: [['/hardware/graphics-cards/', 'Browse all graphics cards'], ['/blog/1440p-12gb-vs-16gb-vram-benchmark-checklist/', '12 GB vs 16 GB VRAM benchmark checklist'], ['/blog/keep-8gb-vram-gpu-texture-test/', 'Should you keep an 8 GB card?'], ...ctx.related(slug)],
      src: L.sources([...gpuSrc(list), G.VRAM_TEST]) }));
  };
  tier('gpus-with-16gb-vram-or-more', 'Every Graphics Card With 16 GB of VRAM or More (2020–2026)', g => g.specs.Memory >= 16, 'Graphics cards with 16 GB or more video memory', 'All desktop graphics cards since 2020 in our catalog with at least 16 GB of VRAM, ranked by memory bandwidth, with power draw and who needs that much memory.', [
    ['who', 'Who needs 16 GB?', [p('Sixteen gigabytes gives headroom for 1440p and 4K with high-resolution textures, for path-traced games with large memory footprints, and for local AI models where the whole model should fit in VRAM. For 1080p esports titles it is rarely the limiting factor.')]],
    ['caveat', 'Memory is not speed', [p('A 16 GB budget card is not faster than a 12 GB upper-mid-range card simply because of capacity. Compare bandwidth and, more importantly, benchmarks: the table shows how widely bandwidth varies among 16 GB cards.')]]]);
  tier('gpus-with-12gb-vram', '12 GB Graphics Cards Compared: Every Model From RTX 3060 to RTX 5070', g => g.specs.Memory >= 10 && g.specs.Memory <= 12, 'Graphics cards with 10–12 GB video memory', 'The 10–12 GB tier is the mainstream 1440p sweet spot. Here is every such desktop card since 2020 in our catalog, ranked by memory bandwidth.', [
    ['who', 'Is 12 GB enough?', [p('For 1080p and most 1440p gaming, 12 GB currently covers high settings in the large majority of games. The most demanding recent releases at maximum textures, and local AI models beyond small sizes, are where 16 GB starts to matter.')]]]);
  tier('8gb-graphics-cards-compared', '8 GB Graphics Cards in 2026: Every Model Compared and When 8 GB Is Enough', g => g.specs.Memory === 8, 'Graphics cards with 8 GB video memory', 'Every 8 GB desktop graphics card since 2020 in our catalog, ranked by bandwidth, with honest advice on when 8 GB still works and when it does not.', [
    ['when', 'When 8 GB still works', [p('Esports titles, older games and 1080p at medium-to-high textures remain comfortable on 8 GB. Problems appear when a game’s texture and asset budget exceeds the card’s memory: stutter, missing textures or sudden frame-time spikes.'), p('TechSpot’s matched tests of the 8 GB and 16 GB RTX 5060 Ti are a clear demonstration that the same GPU can perform very differently once memory runs out, especially on PCIe 3.0 systems.')]]]);
  tier('low-power-graphics-cards-under-150w', 'Low-Power Graphics Cards: Every Modern GPU Rated 150 W or Less', g => g.specs['Board power'] <= 150, 'Graphics cards rated 150 W or less', 'Building a small, quiet or prebuilt-upgrade PC? These are the modern graphics cards in our catalog with a rated board power of 150 W or less.', [
    ['why', 'Why board power matters for small PCs', [p('Lower board power means less heat for the case to remove, smaller coolers and less load on the power supply. Office and small-form-factor prebuilts often have limited power supplies and few or no PCIe power connectors.'), p('Cards rated at 75 W or less can be designed to draw all their power from the PCIe slot, but not every board version does: check the exact model’s power connector before buying for a system without spare cables.')]]]);
  const bw = modern.filter(g => g.year >= 2022).sort((x, y) => y.specs['Memory bandwidth'] - x.specs['Memory bandwidth']);
  out.push(make({ slug: 'gpu-memory-bandwidth-ranking', title: 'GPU Memory Bandwidth Ranking: Every Graphics Card Since 2022 Compared', group: 'GPU lineups and upgrade paths', kind: 'gpu-tier', keys: bw.map(g => g.id),
    description: 'Memory bandwidth for every desktop graphics card since 2022 in our catalog, ranked, with an explanation of what bandwidth does and does not predict.',
    lead: 'Memory bandwidth measures how quickly a GPU can move data to and from its video memory. This ranking covers every desktop card since 2022 in our catalog.',
    tbl: gpuTable('Memory bandwidth ranking', bw), figure: L.rankBars('bwr', 'Memory bandwidth ranking', 'Ranked GPU bandwidth', bw.slice(0, 20).map(g => ({ label: G.short(g), value: g.specs['Memory bandwidth'] })), 'GB/s', 'Top 20 shown; the full list is in the table.'),
    sections: [['meaning', 'What bandwidth tells you', [p('Bandwidth matters most at high resolutions and with heavy textures. Large on-die caches, such as AMD Infinity Cache and the bigger L2 caches in recent NVIDIA cards, reduce how often the GPU needs to reach video memory, so bandwidth comparisons work best within one architecture.')]]],
    links: [['/hardware/graphics-cards/', 'Browse all graphics cards'], ['/blog/hbm-ddr-gddr-memory-explained/', 'HBM vs DDR vs GDDR explained'], ...ctx.related('gpu-memory-bandwidth-ranking')], src: gpuSrc(bw) }));

  // Upgrade paths.
  const candidates = ['rtx5050', 'rtx5060', 'rtx5060ti16', 'rtx5070', 'rtx5070ti', 'rx9060xt16', 'rx9070', 'rx9070xt', 'arcb580', 'rtx4060', 'rx7600', 'rx7800xt'];
  const upgrade = (fromId, extra) => {
    const from = by(fromId);
    const list = candidates.map(by).filter(g => g.specs['Memory bandwidth'] > from.specs['Memory bandwidth'] * 0.95 && g.id !== fromId);
    const F = G.short(from);
    const slug = 'upgrade-from-' + L.slugify(F);
    out.push(make({ slug, title: `Best Upgrade From a ${F}: ${list.length} Modern Graphics Cards Compared`, group: 'GPU lineups and upgrade paths', kind: 'gpu-upgrade', keys: [fromId, ...list.map(g => g.id)],
      description: `Upgrading from a ${F}? Compare VRAM, bandwidth and power of ${list.length} current cards against yours, plus PSU, CPU and case checks before you buy.`,
      lead: `The ${F} (${from.year}, ${num(from.specs.Memory, 1)} GB, ${num(from.specs['Memory bandwidth'])} GB/s${from.specs['Board power'] ? ', ' + from.specs['Board power'] + ' W' : ''}) is a common starting point for an upgrade. Below, every current card we track is compared with it on memory, bandwidth and power.`,
      tbl: table(`Modern cards compared with the ${F}`, ['Graphics card', 'VRAM', 'vs ' + F, 'Bandwidth', 'vs ' + F, 'Board power'], list.map(g => [G.short(g), num(g.specs.Memory, 1) + ' GB', (g.specs.Memory === from.specs.Memory ? 'Same' : L.pctText(g.specs.Memory, from.specs.Memory)), num(g.specs['Memory bandwidth']) + ' GB/s', L.pctText(g.specs['Memory bandwidth'], from.specs['Memory bandwidth']), g.specs['Board power'] + ' W'])),
      figure: L.rankBars('up-' + slug, `VRAM of upgrade candidates vs ${F}`, 'VRAM comparison', [{ label: F + ' (current)', value: from.specs.Memory }, ...list.map(g => ({ label: G.short(g), value: g.specs.Memory }))], 'GB', `Video memory of each candidate compared with the ${F}.`, 1),
      sections: [
        ['features', 'What you gain beyond speed', [p(`The ${esc(F)} feature list reads: ray tracing, ${esc(G.features(from).rt)}; upscaling, ${esc(G.features(from).up)}. Every card in the table supports hardware ray tracing and a current upscaler (DLSS, FSR 4 or XeSS depending on the brand). ${G.features(from).legacy ? 'NVIDIA also lists this card’s generation in its legacy driver group, so new game optimizations are a reason to move on.' : ''}`), ...(extra || [])]],
        ['checks', 'Check these before buying', [ul([`Power supply: compare the new card’s recommended PSU with your unit’s wattage and PCIe connectors.`, 'Case: measure available length and thickness; many current cards are longer than older models.', `CPU: an older processor can cap frame rates, so a big GPU jump may need a platform upgrade to pay off.`, 'PCIe: cards with a x8 link lose some performance on PCIe 3.0 boards, most visibly when they run out of VRAM.'])]],
        ['pick', 'Picking a tier', [p('For 1080p, the entry cards in the table already deliver a large step up. For 1440p, aim for 12 GB or more. Use benchmarks of your own games to compare price per frame among the shortlisted cards.')]]],
      links: [['/learn/' + fromId + '.html', `${F} specifications`], ...gpuLinks(list), ['/blog/cpu-or-gpu-upgrade-for-gaming/', 'CPU or GPU upgrade first?'], ['/blog/choose-a-pc-power-supply/', 'Choose a power supply'], ...ctx.related(slug)],
      src: L.sources([...gpuSrc([from, ...list]), ...G.features(from).src]) }));
  };
  for (const id of ['gtx1060', 'gtx1070', 'gtx1080ti', 'gtx1660s', 'rtx2060', 'rtx2070s', 'rtx3060', 'rtx3070', 'rx580', 'rx5700xt', 'rx6600', 'gtx1650']) upgrade(id);
  return out;
}

function cpuRoundups(cpus, ctx) {
  const by = id => cpus.find(c => c.id === id);
  const out = [];
  const lineup = (slug, title, name, ids, lead, paras, extraSrc = []) => {
    const list = ids.map(by);
    out.push(make({ slug, title, group: 'CPU lineups and upgrade paths', kind: 'cpu-lineup', keys: ids,
      description: `${name} compared: cores, threads, cache, clocks and power for every model, with advice on which one to buy for gaming and work.`.slice(0, 180),
      lead, tbl: cpuTable(`${name} specifications`, list),
      figure: L.rankBars('c-' + slug, `${name} thread counts`, list.map(c => C.short(c) + ' ' + c.specs['CPU threads']).join(', '), list.map(c => ({ label: C.short(c), value: c.specs['CPU threads'] })), 'threads', 'Thread count by model from manufacturer specifications.'),
      sections: paras, links: [...list.slice(0, 6).map(c => ['/learn/' + c.id + '.html', C.short(c) + ' specifications']), ['/hardware/processors/', 'Browse all processors'], ['/blog/how-to-choose-a-processor/', 'How to choose a processor'], ...ctx.related(slug)],
      src: L.sources([...cpuSrc(list), ...extraSrc]) }));
  };
  lineup('amd-x3d-cpus-compared', 'Every AMD X3D CPU Compared: 5700X3D to 9950X3D', 'AMD Ryzen X3D processors', ['5700x3d', '5800x3d', '7800x3d', '7900x3d', '7950x3d', '9800x3d', '9900x3d', '9950x3d'], 'AMD’s X3D processors add stacked L3 cache, which many games use well. Here is every X3D desktop chip in our catalog on AM4 and AM5.', [
    ['cache', 'Why the cache matters', [p('AMD 3D V-Cache keeps more game data next to the cores. The eight-core X3D models put all cores beside the extra cache; the 12- and 16-core models place it on one of two core complexes, and rely on scheduling to keep games there.')]],
    ['pick', 'Which X3D to buy', [ul(['On AM4: the 5700X3D and 5800X3D are the final high-end gaming upgrades for existing boards (BIOS permitting).', 'On AM5 for gaming: the eight-core X3D chips are the focused choice.', 'For gaming plus heavy multithreaded work: the 12- and 16-core X3D models add cores at a higher price.'])]]], [C.VCACHE, C.AM4, C.AM5]);
  lineup('ryzen-9000-series-compared', 'Ryzen 9000 Series Compared: 9600X, 9700X, 9900X, 9950X and X3D Models', 'AMD Ryzen 9000 series', ['9600x', '9700x', '9800x3d', '9900x', '9900x3d', '9950x', '9950x3d'], 'Zen 5 desktop processors for socket AM5, from six to sixteen cores.', [['pick', 'Choosing a Ryzen 9000 chip', [p('The 65 W 9600X and 9700X are efficient all-rounders; X3D models target gaming; the 12- and 16-core chips target creators. All use AM5 and DDR5.')]]], [C.AM5, C.VCACHE]);
  lineup('ryzen-7000-series-compared', 'Ryzen 7000 Series Compared: 7500F to 7950X3D Specs and Value', 'AMD Ryzen 7000 series', ['7500f', '7600', '7600x', '7700', '7700x', '7800x3d', '7900', '7900x', '7900x3d', '7950x', '7950x3d'], 'The first AM5 generation spans budget six-cores to sixteen-core flagships, and many are now discounted.', [['nonx', 'X vs non-X', [p('Non-X models such as the 7600, 7700 and 7900 share core counts with their X siblings but have a 65 W rating and slightly lower clocks, so they run cooler and come with a boxed cooler in many regions.')]]], [C.AM5]);
  lineup('ryzen-5000-am4-cpus-compared', 'Ryzen 5000 Series Compared: The Best AM4 Upgrade CPUs Side by Side', 'AMD Ryzen 5000 series (AM4)', ['5500', '5600', '5600x', '5600g', '5700g', '5700x', '5800x', '5700x3d', '5800x3d', '5900x', '5950x'], 'Ryzen 5000 is the final desktop CPU family for AM4, making it the usual drop-in upgrade for older Ryzen systems.', [['bios', 'BIOS first', [p('Older AM4 boards need a BIOS update before they recognise Ryzen 5000 chips. AMD and board makers publish support lists; update with your current CPU installed.')]], ['g', 'G-series and 5500 caveats', [p('The 5600G, 5700G and 5500 have half the L3 cache of the 5600X class and are limited to PCIe 3.0, which matters with fast GPUs and NVMe drives.')]]], [C.AM4, C.AMD_BIOS]);
  lineup('intel-core-ultra-200s-compared', 'Intel Core Ultra 200S Compared: 245K vs 265K vs 285K', 'Intel Core Ultra 200S', ['ultra5245k', 'ultra7265k', 'ultra9285k'], 'Arrow Lake moved Intel desktops to socket LGA1851 and DDR5, and dropped Hyper-Threading.', [['ht', 'No Hyper-Threading', [p('Each core runs a single thread, so thread counts equal core counts. The mix of performance and efficiency cores still makes direct core comparisons with AMD imprecise.')]]], [C.SOCKETS]);
  lineup('intel-14th-gen-cpus-compared', 'Intel 14th Gen Core Compared: i3 to i9-14900KS Specs', 'Intel 14th Gen Core', ['i514400f', 'i514600', 'i514600k', 'i714700', 'i714700k', 'i914900', 'i914900k', 'i914900ks'], 'Raptor Lake Refresh is the last Intel generation for LGA1700 and supports DDR4 or DDR5 depending on the motherboard.', [['bios', 'Update the BIOS', [p('Intel released microcode updates for 13th and 14th Gen desktop processors; install the latest BIOS from your board maker before tuning or troubleshooting stability.')]], ['nonk', 'K vs non-K', [p('Non-K models are locked and rated at 65 W base power, which suits B-series boards and smaller coolers.')]]], [C.SOCKETS]);
  lineup('intel-12th-gen-cpus-compared', 'Intel 12th Gen Core Compared: i3-12100F to i9-12900KS', 'Intel 12th Gen Core', ['i312100f', 'i512400f', 'i512600k', 'i712700', 'i712700k', 'i912900', 'i912900k', 'i912900ks'], 'Alder Lake introduced hybrid performance and efficiency cores and the LGA1700 socket.', [['upgrade', 'Upgrade path', [p('LGA1700 boards can move to 13th and 14th Gen chips with a BIOS update, making a 12th Gen system a sensible base for a later CPU swap.')]]], [C.SOCKETS]);
  lineup('amd-apus-compared-integrated-graphics', 'AMD APUs Compared: Ryzen 8700G, 8600G, 5700G and More for Gaming Without a GPU', 'AMD Ryzen G-series APUs', ['3200g', '3400g', '4600g', '4700g', '5600g', '5700g', '8500g', '8600g', '8700g'], 'AMD G-series processors include integrated Radeon graphics, so a PC can run games without a graphics card.', [['igpu', 'Integrated graphics depends on memory', [p('APU graphics share system memory, so dual-channel RAM is essential and faster memory helps. The GPU core counts in our catalog are compute units; the 8000G chips also use a newer graphics architecture than the 5000G chips.')]]], [C.AM4, C.AM5]);
  lineup('threadripper-cpus-compared', 'Threadripper Compared: 1950X to 7995WX Core Counts and Platforms', 'AMD Ryzen Threadripper', ['1950x', '2990wx', '3970x', '3990x', '5995wx', '7995wx'], 'Threadripper targets workstations with very high core counts, more memory channels and more PCIe lanes.', [['platform', 'Each generation changed sockets', [p('TR4, sTRX4, sWRX8 and sTR5 are separate platforms, so Threadripper upgrades usually mean a new motherboard. Check memory type and channel count before buying used.')]]]);
  lineup('intel-quad-core-to-modern-upgrade', 'Still on an i7-2600K, 4790K or 7700K? Quad-Core Intel CPUs Compared With Modern Chips', 'Intel quad-core and modern upgrade options', ['i72600k', 'i73770k', 'i74790k', 'i76700k', 'i77700k', 'i512400f', 'i514600k', '7600', '7800x3d'], 'Many long-lived gaming PCs still run four-core Intel chips. This table puts them beside modern budget and gaming CPUs.', [['why', 'Why four cores now struggle', [p('Recent games spread work across more threads, so four-core, eight-thread processors increasingly limit frame rates and 1% lows. A modern six-core chip roughly doubles available threads in many cases while adding much higher per-core performance.')]], ['cost', 'Platform cost', [p('Every option in the table needs a new motherboard and memory compared with these older sockets, so price the processor, board and RAM together.')]]], [C.SOCKETS, C.AM5]);
  return out;
}

function phoneRoundups(phones, ctx) {
  const out = [];
  const valid = phones.filter(ph => !P.foldable(ph));
  const rank = (slug, title, sortFn, valueFn, unit, digits, lead, paras, filter = () => true, n = 20) => {
    const list = valid.filter(filter).filter(ph => valueFn(ph) != null).sort(sortFn).slice(0, n);
    out.push(make({ slug, title, group: 'Phone size rankings', kind: 'phone-rank', keys: list.map(ph => ph.id),
      description: lead.slice(0, 175), lead,
      tbl: table(title, ['Rank', 'Phone', 'Dimensions', 'Weight', 'Screen'], list.map((ph, i) => [String(i + 1), ph.name, `${ph.h} × ${ph.w} × ${ph.d} mm`, ph.g ? ph.g + ' g' : '—', ph.diag ? ph.diag + ' in' : '—'])),
      figure: L.rankBars('pr-' + slug, title, list.map(ph => ph.name).join(', '), list.map(ph => ({ label: ph.name, value: valueFn(ph) })), unit, 'Values calculated from manufacturer dimensions in our catalog.', digits),
      sections: paras, links: [['/phones/', 'Browse all phones'], ['/blog/phone-body-size-vs-screen-diagonal/', 'Why screen diagonal is not phone size'], ['/blog/choose-smaller-phone-practical-checklist/', 'Choosing a smaller phone'], ...list.slice(0, 4).map(ph => ['/phones/' + ph.id + '/', ph.name + ' details']), ...ctx.related(slug)],
      src: L.sources(list.map(ph => [`${P.maker(ph)} ${ph.name} specifications`, ph.source])) }));
  };
  const mid = [p('Rankings use the outside dimensions published by each manufacturer. Camera bumps and cases are excluded, and older models may be hard to buy new or may no longer receive software updates.')];
  rank('smallest-phones-ranked-by-size', 'Smallest Phones Ranked by Front Footprint', (a, b) => P.footprint(a) - P.footprint(b), ph => P.footprint(ph) / 100, 'cm²', 1, 'The smallest phones in our catalog, ranked by front footprint (height × width) from manufacturer dimensions, with weight and screen size.', [['method', 'How we ranked them', mid], ['small', 'Small phones today', [p('Recent flagships have grown, so the smallest phones in this list are mostly older models. If you want a compact current phone, compare the base models of each brand, which are usually the smallest in a lineup.')]]]);
  rank('lightest-phones-ranked', 'Lightest Phones Ranked by Weight', (a, b) => a.g - b.g, ph => ph.g, 'g', 0, 'The lightest phones in our catalog ranked by manufacturer-listed weight, with dimensions and screen size for context.', [['method', 'Notes', mid]], ph => ph.g);
  rank('heaviest-phones-ranked', 'Heaviest Phones Ranked by Weight', (a, b) => b.g - a.g, ph => ph.g, 'g', 0, 'The heaviest phones in our catalog by manufacturer-listed weight. Big screens, large batteries and titanium or steel frames all add grams.', [['method', 'Notes', mid]], ph => ph.g);
  rank('thinnest-phones-ranked', 'Thinnest Phones Ranked by Thickness', (a, b) => a.d - b.d, ph => ph.d, 'mm', 2, 'Phones in our catalog ranked by body thickness, excluding the camera bump, from manufacturer specifications.', [['method', 'Notes', [...mid, p('Thin bodies often come with larger camera bumps, so the thinnest phone may not lie flattest on a desk.')]]]);
  rank('biggest-phone-screens-ranked', 'Biggest Phone Screens Ranked by Diagonal', (a, b) => b.diag - a.diag, ph => ph.diag, 'in', 2, 'Phones in our catalog ranked by screen diagonal, with body size so you can see how much phone each screen costs.', [['method', 'Notes', [p('Diagonal does not capture aspect ratio: a taller screen has less area at the same diagonal. See the screen-to-body ranking for estimated display area.')]]], ph => ph.diag);
  rank('sharpest-phone-screens-ppi-ranking', 'Sharpest Phone Screens: Pixel Density (PPI) Ranking', (a, b) => P.ppi(b) - P.ppi(a), ph => P.ppi(ph), 'ppi', 0, 'Phones ranked by calculated pixel density, using each manufacturer’s resolution and screen diagonal.', [['method', 'How PPI is calculated', [p('Pixel density is the diagonal pixel count divided by the diagonal in inches. Above roughly 400 ppi, individual pixels are very hard to see at normal viewing distance, so differences at the top of this list are mostly academic.')]]], ph => P.ppi(ph));
  rank('phone-screen-to-body-ratio-ranking', 'Phone Screen-to-Body Ratio Ranking (Estimated)', (a, b) => P.ratio(b) - P.ratio(a), ph => P.ratio(ph), '%', 0, 'Which phones fit the most screen into the smallest body? Estimated display area as a share of the front, calculated from resolution, diagonal and dimensions.', [['method', 'How we estimated it', [p('We derive the screen’s aspect ratio from its resolution, compute the rectangular display area from the diagonal, and divide by height × width. Rounded corners, notches and punch-holes are not subtracted, so real figures are slightly lower.')]]], ph => P.ratio(ph));
  rank('narrowest-phones-for-one-hand-use', 'Narrowest Phones for One-Handed Use, Ranked by Width', (a, b) => a.w - b.w, ph => ph.w, 'mm', 1, 'Width is the dimension that most affects one-handed use. These are the narrowest phones in our catalog by manufacturer dimensions.', [['why', 'Why width beats diagonal', [p('Your thumb has to cross the screen’s width; a slightly taller phone is easier to manage than a slightly wider one. Edge curvature and case thickness also change the feel.')]]]);
  const series = (slug, title, filter, lead) => {
    const list = valid.filter(filter).sort((a, b) => P.footprint(a) - P.footprint(b));
    out.push(make({ slug, title, group: 'Phone size rankings', kind: 'phone-series', keys: list.map(ph => ph.id), description: lead.slice(0, 175), lead,
      tbl: table(title, ['Model', 'Height', 'Width', 'Thickness', 'Weight', 'Screen'], list.map(ph => [ph.name, ph.h + ' mm', ph.w + ' mm', ph.d + ' mm', ph.g ? ph.g + ' g' : '—', ph.diag ? ph.diag + ' in' : '—'])),
      figure: L.rankBars('ps-' + slug, title, list.map(ph => ph.name).join(', '), list.map(ph => ({ label: ph.name, value: ph.h })), 'mm', 'Height of each model, shortest first.', 1),
      sections: [['trend', 'How the sizes changed', [p(`From the smallest to the largest model here, height ranges from ${Math.min(...list.map(x => x.h))} mm to ${Math.max(...list.map(x => x.h))} mm and width from ${Math.min(...list.map(x => x.w))} mm to ${Math.max(...list.map(x => x.w))} mm. Use the table to find a current model close in size to a phone you liked.`)]]],
      links: [['/phones/', 'Browse all phones'], ...list.slice(0, 5).map(ph => ['/phones/' + ph.id + '/', ph.name + ' details']), ...ctx.related(slug)],
      src: L.sources(list.map(ph => [`${P.maker(ph)} ${ph.name} specifications`, ph.source])) }));
  };
  series('every-iphone-size-compared', 'Every iPhone Size Compared: iPhone 6 to iPhone 17 Pro Max', ph => /^iPhone/.test(ph.name), 'Dimensions, weight and screen size of every iPhone in our catalog from the iPhone 6 to the iPhone 17 Pro Max, sorted from smallest to largest.');
  series('google-pixel-sizes-compared', 'Google Pixel Sizes Compared: Pixel 5 to Pixel 9 Pro', ph => /^Pixel/.test(ph.name), 'Dimensions, weight and screen size of every Google Pixel in our catalog, sorted from smallest to largest.');
  series('samsung-galaxy-s-sizes-compared', 'Samsung Galaxy S Sizes Compared: Galaxy S III to S25', ph => /^Galaxy S/.test(ph.name), 'Dimensions, weight and screen size of every Samsung Galaxy S model in our catalog, from the Galaxy S III to the Galaxy S25 and Ultra models.');
  series('iphone-pro-vs-pro-max-sizes-by-generation', 'iPhone Pro vs Pro Max Sizes by Generation', ph => /Pro/.test(ph.name) && /^iPhone/.test(ph.name), 'How big is the gap between the iPhone Pro and Pro Max? Dimensions for every Pro and Pro Max generation in our catalog.');
  return out;
}

module.exports = { gpuRoundups, cpuRoundups, phoneRoundups, make };
