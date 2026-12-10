'use strict';
// "What power supply do I need for <GPU>?" guides. Wattage suggestions are a
// labelled calculation from the catalog's rated board power, never a vendor claim.
const L = require('./lib.cjs');
const G = require('./gpu.cjs');
const { esc, num, p, ul, table, link, pick } = L;

const SIZES = [450, 550, 650, 750, 850, 1000, 1200, 1300, 1600];
const REST = 50; // motherboard, memory, storage, fans and USB allowance
const HEADROOM = 1.4;
const CPU_CLASSES = [
  { key: 'efficient', label: 'Efficient 65 W-class CPU', example: 'Ryzen 5 7600 or Core i5-14400F class', watts: 90 },
  { key: 'gaming', label: 'Gaming CPU up to about 150 W', example: 'Ryzen 7 9800X3D or Core i5-14600K class', watts: 150 },
  { key: 'flagship', label: 'High-power flagship CPU', example: 'Core i9-14900K or Ryzen 9 9950X class', watts: 250 },
];

const roundUp = (watts, floor) => SIZES.find(s => s >= Math.max(watts, floor)) || SIZES[SIZES.length - 1];
const floorFor = board => (board >= 150 ? 550 : 450);

function plan(gpu) {
  const board = gpu.specs['Board power'];
  return CPU_CLASSES.map(c => {
    const load = board + c.watts + REST;
    return { ...c, load, psu: roundUp(load * HEADROOM, floorFor(board)) };
  });
}

const slugFor = gpu => L.slugify(G.short(gpu)) + '-power-supply-psu-requirements';

function connectorNote(gpu, board) {
  const lines = [];
  if (gpu.brand === 'NVIDIA' && /Ada Lovelace|Blackwell/.test(gpu.architecture)) {
    lines.push(`Many RTX 40 and RTX 50 series cards use the 16-pin 12VHPWR / 12V-2x6 connector, while some ${G.short(gpu)} partner boards keep 8-pin PCIe plugs. Look at the exact model you are buying.`);
    lines.push('With a 16-pin card, push the plug fully home and avoid a tight bend right at the connector. A power supply with a native 12V-2x6 cable avoids adapters.');
  } else if (board > 225) {
    lines.push(`At ${board} W, most ${G.short(gpu)} boards need two or more 8-pin PCIe power connectors. Use separate cables from the power supply rather than one daisy-chained cable where you can.`);
  } else if (board > 75) {
    lines.push(`Most ${G.short(gpu)} boards use one or two 8-pin (or 6-pin) PCIe power connectors. Check the card's spec page and make sure your power supply has enough PCIe cables.`);
  } else {
    lines.push(`At ${board} W, some ${G.short(gpu)} models draw all their power from the PCIe slot (up to 75 W) and need no extra cable, while others add a 6-pin plug. Check the exact model.`);
  }
  return lines;
}

function article(gpu, gpus, psus, ctx) {
  const N = G.short(gpu);
  const board = gpu.specs['Board power'];
  const rows = plan(gpu);
  const mid = rows[1];
  const slug = slugFor(gpu);
  const title = pick(slug, [`What PSU Do I Need for the ${N}? Wattage Guide`, `${N} PSU Requirements: What Wattage Do You Need?`, `${N} Power Supply Guide: Wattage and Connectors`]);
  const description = `The ${N} is rated at ${board} W board power. With a typical gaming CPU we suggest a ${mid.psu} W power supply (${rows[0].psu}–${rows[2].psu} W depending on the CPU). See how that figure is worked out, plus connectors and running costs.`;

  const lead = `The ${N} has a rated board power of ${board} W, according to ${gpu.brand}'s specification. Add a typical gaming processor and the rest of a PC, and the whole system can draw around ${num(mid.load)} W under heavy gaming load. Our worked suggestion is a good-quality ${mid.psu} W power supply, or ${rows[0].psu} W with an efficient 65 W-class CPU and ${rows[2].psu} W with a high-power flagship CPU. If the card maker states a higher minimum for your exact model, follow that figure instead.`;

  const tbl = table(`Suggested power supply for an ${N} build`, ['CPU class', 'Example CPUs', 'CPU allowance', 'Estimated system load', 'Suggested PSU'],
    rows.map(r => [r.label, r.example, r.watts + ' W', num(r.load) + ' W', r.psu + ' W']));

  const figure = L.rankBars('psu-' + slug, `Estimated ${N} system load by CPU class`, `Estimated load: ${rows.map(r => r.label + ' ' + r.load + ' W').join(', ')}.`,
    [{ label: `${N} board power`, value: board }, ...rows.map(r => ({ label: r.label.replace(/ CPU.*$/, '') + ' system', value: r.load })), { label: 'Suggested PSU (gaming CPU)', value: mid.psu }],
    'W', `Board power is ${gpu.brand}'s rating. System loads add our CPU allowance plus ${REST} W for the rest of the PC. The last bar is the suggested power supply size for a gaming-CPU build.`);

  const s = [];
  s.push('<section id="method"><h2>How we worked out the wattage</h2>');
  s.push(p(`We start from the ${board} W board power in ${gpu.brand}'s specification. Then we add a CPU allowance for each class in the table, plus ${REST} W for the motherboard, memory, storage, fans and USB devices. Finally we multiply by ${HEADROOM} and round up to a common power supply size.`));
  s.push(p(`That ${Math.round((HEADROOM - 1) * 100)}% headroom matters for three reasons. Graphics cards can briefly spike well above their rated power. Power supplies tend to run quieter and more efficiently around half to two-thirds load. And headroom leaves room for a later upgrade.`));
  s.push(ul([
    `<strong>Board power is not average gaming draw.</strong> It is the card's rated power limit. Many games run below it, but some push the card to its limit for long stretches.`,
    `<strong>Factory-overclocked models can draw more.</strong> Partner cards with raised power limits sometimes need a bigger supply than the reference ${N}.`,
    `<strong>Quality beats the label.</strong> A well-reviewed ${mid.psu} W unit from a reputable line is a better buy than a cheap unit with a bigger number. ATX 3.0 and 3.1 units are designed to handle short GPU power spikes.`,
  ]));
  s.push('</section>');

  s.push('<section id="connectors"><h2>Power connectors to check</h2>');
  for (const line of connectorNote(gpu, board)) s.push(p(esc(line)));
  s.push('</section>');

  const fits = psus.filter(x => x.specs['Rated output'] >= mid.psu).sort((a, b) => a.specs['Rated output'] - b.specs['Rated output'] || a.name.localeCompare(b.name)).slice(0, 8);
  if (fits.length) {
    s.push('<section id="units"><h2>Power supplies in our catalog that meet the suggestion</h2>');
    s.push(p(`These units in our catalog are rated at ${mid.psu} W or more. That covers the gaming-CPU suggestion for the ${N}. Rated output is what a unit can deliver, not what it draws from the wall.`));
    s.push(table(`Catalog power supplies rated ${mid.psu} W or more`, ['Power supply', 'Rated output', 'Form and efficiency'],
      fits.map(x => [`${x.brand} ${x.name}`, x.specs['Rated output'] + ' W', `${x.architecture} · ${x.summary.split('·').pop().trim()}`])));
    s.push('</section>');
  }

  const kwh = (board * 3 * 365) / 1000;
  s.push('<section id="cost"><h2>What the card costs to run</h2>');
  s.push(p(`As an upper-bound example, running the ${N} at its full ${board} W for three hours a day would use about ${num(kwh)} kWh a year. At an assumed $0.15 per kWh, that is roughly $${num(kwh * 0.15)}. Real draw in most games is lower, and idle draw is a small fraction of the rating. Enter your own tariff and hours in the electricity cost tool below.`));
  s.push('</section>');

  const near = gpus.filter(g => g !== gpu && g.year >= 2016 && g.specs['Board power'])
    .sort((a, b) => Math.abs(a.specs['Board power'] - board) - Math.abs(b.specs['Board power'] - board) || b.year - a.year).slice(0, 5);
  s.push('<section id="similar"><h2>Cards with similar power needs</h2>');
  s.push(table(`Graphics cards rated near ${board} W`, ['Graphics card', 'Board power', 'Suggested PSU (gaming CPU)'], near.map(g => [G.short(g), g.specs['Board power'] + ' W', plan(g)[1].psu + ' W'])));
  s.push(p(`If you are choosing between these cards, the power supply suggestion moves very little among cards in the same power class. Cooling, case airflow and noise usually decide more than the wattage figure.`));
  s.push('</section>');

  const src = L.sources([[`${gpu.brand} ${N} specifications`, gpu.source], ...fits.map(x => [`${x.brand} ${x.name} specifications`, x.source])]);
  const body = [
    `<p class="lead">${esc(lead)}</p>`,
    L.contents([['method', 'Method'], ['connectors', 'Connectors'], ...(fits.length ? [['units', 'Power supplies']] : []), ['cost', 'Running cost'], ['similar', 'Similar cards']]),
    tbl,
    figure,
    ...s,
    L.trySection([['/learn/' + gpu.id + '.html', `${N} specifications`], ['/blog/choose-a-pc-power-supply/', 'How to choose a PC power supply'], ['/tools/pc-electricity-cost/', 'Estimate your electricity cost'], ['/builder/', 'Check a full build in the PC builder'], ...near.slice(0, 3).map(g => ['/blog/' + slugFor(g) + '/', `${G.short(g)} power supply guide`]), ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'Power supply guides by graphics card', body, sources: src.map(([, u]) => u), keys: [gpu.id], kind: 'gpu-psu' };
}

function articles(records, ctx) {
  const gpus = records.filter(r => r.cat === 'gpu');
  const psus = records.filter(r => r.cat === 'psu');
  return gpus.filter(g => g.year >= 2016 && g.specs['Board power'] >= 50)
    .sort((a, b) => b.year - a.year || b.specs['Board power'] - a.specs['Board power'] || a.name.localeCompare(b.name))
    .map(g => article(g, gpus, psus, ctx));
}

module.exports = { articles, plan, slugFor };
