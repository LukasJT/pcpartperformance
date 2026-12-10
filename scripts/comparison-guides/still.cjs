'use strict';
// "Is the <GPU> still good in 2026?" guides for cards released 2016-2022.
// Judgements rest on catalog specifications, feature support and sourced
// requirements, not on invented frame rates.
const L = require('./lib.cjs');
const G = require('./gpu.cjs');
const PSU = require('./psu.cjs');
const { esc, num, p, ul, table, pick } = L;

const INDY = ['Indiana Jones and the Great Circle system requirements on Steam (hardware ray tracing required)', 'https://store.steampowered.com/app/2677660/'];
const YEAR = 2026;

const hasRT = gpu => !/^No/.test(G.features(gpu).rt);

function vramVerdict(gb) {
  if (gb <= 4) return { tier: 'retire', text: `${num(gb)} GB of VRAM is the biggest limit. Many recent big-budget games list more than this even in their minimum requirements, so expect very low texture settings or games that run poorly.` };
  if (gb < 8) return { tier: 'tight', text: `${num(gb)} GB of VRAM is now tight. Older and lighter games are fine, but demanding new releases often need low texture settings at 1080p to stay inside the memory budget.` };
  if (gb < 10) return { tier: 'ok', text: `8 GB of VRAM is still enough for 1080p in most games, but more and more new releases need medium textures to avoid stutter. Matched 8 GB versus 16 GB tests of the same GPU show the cost once a game runs out of memory.` };
  if (gb < 16) return { tier: 'good', text: `${num(gb)} GB of VRAM is comfortable for 1080p and usually workable at 1440p. Memory capacity is not the first thing that will hold this card back.` };
  return { tier: 'great', text: `${num(gb)} GB of VRAM is generous even by current standards. It suits high-resolution textures and local AI models that need large amounts of video memory.` };
}

function candidates(gpu, gpus) {
  const own = gpu.specs.Memory, bw = gpu.specs['Memory bandwidth'];
  const fresh = gpus.filter(g => g.year >= 2024 && (g.specs.Memory > own || g.specs['Memory bandwidth'] > bw * 1.25) && g.specs.Memory >= 8);
  const byPower = list => list.sort((a, b) => (a.specs['Board power'] || 999) - (b.specs['Board power'] || 999) || a.name.localeCompare(b.name));
  const same = byPower(fresh.filter(g => G.vendor(g) === G.vendor(gpu))).slice(0, 2);
  const other = byPower(fresh.filter(g => G.vendor(g) !== G.vendor(gpu) && !same.includes(g))).slice(0, 2);
  return [...same, ...other];
}

const slugFor = gpu => 'is-' + L.slugify(G.short(gpu)) + '-still-good-in-2026';

function article(gpu, gpus, ctx) {
  const N = G.short(gpu);
  const age = YEAR - gpu.year;
  const f = G.features(gpu);
  const rt = hasRT(gpu);
  const vram = vramVerdict(gpu.specs.Memory);
  const slug = slugFor(gpu);
  const title = pick(slug, [`Is the ${N} Still Good in 2026? VRAM, Features, Upgrades`, `Is the ${N} Still Worth It in 2026? An Honest Check`, `${N} in 2026: Is It Still Good Enough for Gaming?`]);

  let verdict;
  if (vram.tier === 'retire' || f.old) verdict = 'mostly for older and lighter games now';
  else if (!rt || vram.tier === 'tight') verdict = 'still usable at 1080p, with clear limits';
  else if (vram.tier === 'ok') verdict = 'still a capable 1080p card if you manage texture settings';
  else verdict = 'still a capable card, especially at 1080p and 1440p';
  const description = `The ${N} is ${age} years old: ${num(gpu.specs.Memory, 1)} GB VRAM, ${rt ? 'hardware ray tracing' : 'no ray tracing hardware'}${/^DLSS/.test(f.up) ? ' and DLSS support' : ''}. Our verdict: ${verdict}. Plus the upgrades worth considering.`;

  const lead = [`The ${N} launched in ${gpu.year} with ${num(gpu.specs.Memory, 1)} GB of video memory and ${num(gpu.specs['Memory bandwidth'])} GB/s of bandwidth${gpu.specs['Board power'] ? `, rated at ${gpu.specs['Board power']} W` : ''}.`];
  lead.push(`In ${YEAR}, it is ${verdict}.`);
  if (!rt) lead.push(`The hardest limit is the lack of ray tracing hardware: a small but growing number of games will not run without it.`);
  else if (vram.tier === 'ok' || vram.tier === 'tight') lead.push(`The main limit is video memory rather than features.`);
  lead.push('Here is what it still handles, where it falls short and what to upgrade to.');

  const cand = candidates(gpu, gpus);
  const specTable = table(`${N} compared with current cards`, ['Specification', N, ...cand.map(G.short)], [
    ['Release year', String(gpu.year), ...cand.map(g => String(g.year))],
    ['Video memory', num(gpu.specs.Memory, 1) + ' GB', ...cand.map(g => num(g.specs.Memory, 1) + ' GB')],
    ['Memory bandwidth', num(gpu.specs['Memory bandwidth']) + ' GB/s', ...cand.map(g => num(g.specs['Memory bandwidth']) + ' GB/s')],
    ['Board power', gpu.specs['Board power'] ? gpu.specs['Board power'] + ' W' : 'Not listed', ...cand.map(g => g.specs['Board power'] ? g.specs['Board power'] + ' W' : 'Not listed')],
    ['Ray tracing', rt ? 'Yes' : 'No', ...cand.map(g => hasRT(g) ? 'Yes' : 'No')],
    ['Upscaling', f.up.replace(/;.*$/, ''), ...cand.map(g => G.features(g).up.split(/[;(]/)[0].trim())],
  ]);
  const figure = L.rankBars('still-' + slug, `${N} video memory compared with current cards`, `VRAM: ${N} ${gpu.specs.Memory} GB; ${cand.map(g => G.short(g) + ' ' + g.specs.Memory + ' GB').join('; ')}.`,
    [{ label: N + ` (${gpu.year})`, value: gpu.specs.Memory }, ...cand.map(g => ({ label: G.short(g) + ` (${g.year})`, value: g.specs.Memory }))], 'GB', 'Manufacturer VRAM capacities from our catalog.', 1);

  const s = [];
  s.push('<section id="vram"><h2>Video memory in 2026</h2>');
  s.push(p(esc(vram.text)));
  s.push('</section>');

  s.push('<section id="features"><h2>Features: ray tracing, upscaling and frame generation</h2>');
  s.push(table(`${N} feature support`, ['Feature', N], [['Ray tracing', f.rt], ['Upscaling', f.up], ['Frame generation', f.fg]]));
  if (!rt) s.push(p(`Some new games now require ray tracing hardware outright. Indiana Jones and the Great Circle, for example, lists hardware ray tracing as a requirement on its Steam page, with an RTX 2060 SUPER, RX 6600 or Arc A580 as the minimum. A card without ray tracing hardware, like the ${esc(N)}, cannot meet that requirement however low the settings go. Check each new game's requirements before buying it.`));
  else s.push(p(`The ${esc(N)} supports hardware ray tracing, so it meets the feature requirements of games that need it. Whether ray tracing is worth turning on is another matter: on a card of this age, it usually costs a lot of performance, and upscaling helps recover some of it.`));
  if (f.legacy) s.push(p(`Driver support also matters for a card this old. NVIDIA lists Maxwell, Pascal and Volta GPUs as a separate legacy group in its driver support notes, so check which driver branch still covers the ${esc(N)} before counting on fixes for new games.`));
  if (f.rebar) s.push(p('Intel Arc cards expect Resizable BAR to be enabled. On an older motherboard without that option, performance can drop noticeably.'));
  s.push('</section>');

  s.push('<section id="good"><h2>What it still handles well</h2>');
  const good = ['Esports and competitive games, which are built to run on modest hardware', 'Older and indie games, plus big titles from a few years ago', 'Video playback and everyday desktop use'];
  if (gpu.specs.Memory >= 10) good.push('Local AI experiments with small and mid-sized models, thanks to the memory capacity');
  if (rt && /DLSS/.test(f.up)) good.push('Recent games at 1080p with DLSS upscaling turned on');
  if (!rt && gpu.specs.Memory >= 8) good.push('Many recent games at 1080p with lower settings, as long as they do not require ray tracing');
  s.push(ul(good.map(esc)));
  s.push(p('No frame-rate claims here: performance varies too much by game, CPU and settings. For a specific game, look up recent benchmarks that test this exact card.'));
  s.push('</section>');

  s.push('<section id="upgrade"><h2>When to upgrade, and to what</h2>');
  if (cand.length) {
    s.push(p(`The table above compares the ${esc(N)} with ${cand.map(g => esc(G.short(g))).join(', ')}: current cards with more memory or memory bandwidth. Choose by budget and by the power supply you already have.`));
    s.push(ul(cand.map(g => {
      const extra = g.specs['Board power'] && gpu.specs['Board power'] ? g.specs['Board power'] - gpu.specs['Board power'] : null;
      return `<strong>${esc(G.short(g))}</strong>: ${num(g.specs.Memory, 1)} GB, ${num(g.specs['Memory bandwidth'])} GB/s${extra != null ? `, ${extra > 0 ? extra + ' W more' : extra < 0 ? Math.abs(extra) + ' W less' : 'the same'} board power` : ''}. ${extra == null ? '' : extra > 50 ? 'Check your power supply first.' : 'Usually fits a similar power budget.'}`;
    })));
  }
  s.push(p(`Upgrade if a game you want needs features or memory the ${esc(N)} lacks, or if you have moved to a higher-resolution monitor. If it still runs your games the way you like, keeping it is a perfectly good choice.${rt && gpu.specs.Memory >= 8 ? ' Cards with hardware ray tracing and 8 GB or more still sell reasonably well used, which offsets part of an upgrade.' : ''}`));
  s.push('</section>');

  s.push('<section id="used"><h2>Buying one used?</h2>');
  s.push(p(`A used ${esc(N)} only makes sense well below the price of a new budget card with similar memory, because a new card brings a warranty and current features. Ask for a stress-test video, check the fans and heat, and confirm the seller's model matches the memory size you expect.`));
  s.push('</section>');

  const src = L.sources([[`${gpu.brand} ${N} specifications`, gpu.source], ...cand.map(g => [`${g.brand} ${G.short(g)} specifications`, g.source]), ...f.src, ...(!rt ? [INDY] : []), ...(vram.tier === 'ok' ? [G.VRAM_TEST] : [])]);
  const body = [
    `<p class="lead">${esc(lead.join(' '))}</p>`,
    L.contents([['vram', 'VRAM'], ['features', 'Features'], ['good', 'What it handles'], ['upgrade', 'Upgrades'], ['used', 'Buying used']]),
    specTable,
    figure,
    ...s,
    L.trySection([['/learn/' + gpu.id + '.html', `${N} specifications`], ['/blog/upgrade-from-' + L.slugify(N) + '/', `Best upgrade from a ${N}`], ['/blog/' + PSU.slugFor(gpu) + '/', `${N} power supply guide`], ['/blog/buying-used-pc-parts-checklist/', 'Used PC parts checklist'], ['/blog/cpu-or-gpu-upgrade-for-gaming/', 'CPU or GPU upgrade first?'], ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'Is it still good? Older graphics cards in 2026', body, sources: src.map(([, u]) => u), keys: [gpu.id], kind: 'gpu-still' };
}

function articles(records, ctx) {
  const gpus = records.filter(r => r.cat === 'gpu');
  return gpus.filter(g => g.year >= 2016 && g.year <= 2022 && !/Ada Lovelace|RDNA 3/.test(g.architecture) && !/TITAN/i.test(g.name))
    .sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))
    .map(g => article(g, gpus, ctx));
}

module.exports = { articles, slugFor };
