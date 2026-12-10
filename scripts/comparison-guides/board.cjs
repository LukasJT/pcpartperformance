'use strict';
// "Which motherboard for <CPU>?" compatibility guides: socket, chipsets,
// memory type, BIOS caveats and the catalog boards that fit.
const L = require('./lib.cjs');
const C = require('./cpu.cjs');
const { esc, num, p, ul, table, pick } = L;

const socket = cpu => (cpu.architecture.split('·')[1] || '').trim();
const family = cpu => cpu.architecture.split('·')[0].trim();
const short = cpu => cpu.name;

const PLATFORMS = {
  AM5: {
    memory: 'DDR5 only',
    source: C.AM5,
    chipsets: [
      ['X870E', 'Flagship; USB4 and PCIe 5.0 graphics and storage', 'Yes'],
      ['X870', 'High-end; USB4 and PCIe 5.0 graphics and storage', 'Yes'],
      ['B850', 'Mainstream; PCIe 5.0 storage', 'Yes'],
      ['B840', 'Entry-level, trimmed connectivity', 'Check the board'],
      ['X670E / X670', 'First-wave high-end AM5 boards', 'Yes'],
      ['B650E / B650', 'First-wave mainstream AM5 boards', 'Yes'],
      ['A620', 'Budget; fewest features', 'No CPU overclocking'],
    ],
    bios: cpu => /Zen 5/.test(cpu.architecture)
      ? 'X670E, X670, B650E, B650 and A620 boards first shipped before Ryzen 9000. Many need a BIOS update before they will boot this CPU, so check the board maker\'s CPU support list and BIOS version. Boards with USB BIOS Flashback can update without a working CPU. 800-series boards support Ryzen 9000 out of the box.'
      : /G$/.test(cpu.name) || /8\d00/.test(cpu.name)
        ? 'Ryzen 8000-series APUs arrived after the first AM5 boards, so an older board may need a BIOS update first. Check the board maker\'s CPU support list before you buy.'
        : 'Every AM5 chipset supports Ryzen 7000-series processors. Newer BIOS versions still bring memory compatibility and security fixes, so update after building.',
    tip: 'AM5 is AMD\'s current socket, and AMD has carried several CPU generations on it. That makes the board a longer-term investment than on most Intel platforms.',
  },
  AM4: {
    memory: 'DDR4 only',
    source: C.AM4,
    chipsets: [
      ['X570', 'High-end; PCIe 4.0 from the chipset', 'Yes'],
      ['B550', 'Mainstream; PCIe 4.0 from the CPU slots', 'Yes'],
      ['A520', 'Budget', 'No CPU overclocking'],
      ['X470 / B450', 'Previous generation; BIOS update often needed for newer CPUs', 'Yes'],
      ['X370 / B350 / A320', 'First generation; support for newer CPUs depends on board maker BIOS', 'X370 and B350 yes; A320 no'],
    ],
    bios: cpu => /Zen 3/.test(cpu.architecture)
      ? 'Ryzen 5000 is supported on 500-series boards and, after BIOS updates, on most 400-series boards and many 300-series boards. Support on older boards depends on whether the maker released a BIOS for that model, so check its CPU support list first. Update the BIOS with your old CPU installed, or use BIOS Flashback.'
      : /Zen 2/.test(cpu.architecture)
        ? 'This Zen 2 processor runs on 400 and 500-series boards, and on many 300-series boards with a BIOS update. Check the board\'s CPU support list for the exact model.'
        : 'Zen and Zen+ processors, including the Ryzen 1000 and 2000 series and the Ryzen 3200G and 3400G APUs, are not supported on B550 and A520 boards. Look at 300 and 400-series boards, and confirm the exact processor on the board\'s CPU support list.',
    tip: 'AM4 is a mature, end-of-line platform. It is a great upgrade target for an existing AM4 PC, but a new build usually makes more sense on AM5 unless the budget is very tight.',
  },
  LGA1700: {
    memory: 'DDR5 or DDR4, decided by the motherboard (never both)',
    source: C.SOCKETS,
    chipsets: [
      ['Z790', 'Enthusiast 700-series', 'Yes, with K-series CPUs'],
      ['H770', 'Mid-range 700-series', 'Memory overclocking only'],
      ['B760', 'Mainstream 700-series', 'Memory overclocking only'],
      ['Z690', 'Enthusiast 600-series', 'Yes, with K-series CPUs'],
      ['H670 / B660', 'Mid-range and mainstream 600-series', 'Memory overclocking only'],
      ['H610', 'Budget 600-series', 'No'],
    ],
    bios: cpu => /Raptor/.test(cpu.architecture)
      ? '600-series boards (Z690, H670, B660, H610) need a BIOS update before they run 13th or 14th Gen chips. 700-series boards support them out of the box. Intel also issued microcode updates for 13th and 14th Gen stability, so install the latest BIOS whichever board you choose.'
      : 'Every 600 and 700-series LGA1700 board supports 12th Gen chips out of the box.',
    tip: 'LGA1700 runs 12th, 13th and 14th Gen Core. Intel\'s newer Core Ultra 200S chips use a different socket, LGA1851, so treat an LGA1700 board as a final upgrade path.',
  },
  LGA1851: {
    memory: 'DDR5 only',
    source: C.SOCKETS,
    chipsets: [
      ['Z890', 'Enthusiast', 'Yes, with K-series CPUs'],
      ['B860', 'Mainstream', 'Memory overclocking only'],
      ['H810', 'Budget', 'No'],
    ],
    bios: () => 'All 800-series boards support Core Ultra 200S processors. Updating to the latest BIOS still matters, because Intel has shipped performance and stability firmware updates for this platform.',
    tip: 'LGA1851 is Intel\'s socket for Core Ultra 200S desktop processors. It keeps the LGA1700 cooler mounting pattern, so most LGA1700 coolers fit, but confirm with the cooler maker\'s compatibility list.',
  },
  LGA1200: {
    memory: 'DDR4 only',
    source: C.SOCKETS,
    chipsets: [
      ['Z590', 'Enthusiast 500-series', 'Yes, with K-series CPUs'],
      ['H570 / B560', 'Mainstream 500-series', 'Memory overclocking on most boards'],
      ['H510', 'Budget 500-series', 'No'],
      ['Z490', 'Enthusiast 400-series', 'Yes, with K-series CPUs'],
      ['H470 / B460 / H410', 'Mainstream and budget 400-series', 'No'],
    ],
    bios: cpu => /Rocket/.test(cpu.architecture)
      ? '11th Gen processors are not supported on H410 and B460 boards. Z490 and H470 boards need a suitable BIOS, while 500-series boards support 11th Gen natively.'
      : '10th Gen processors run on both 400 and 500-series LGA1200 boards.',
    tip: 'LGA1200 is an end-of-line platform. Buy a board only to repair or upgrade an existing system; a new build is better served by a current socket.',
  },
};

function answer(cpu) {
  const s = socket(cpu), a = cpu.architecture;
  if (s === 'AM5') return /Zen 5/.test(a) || /8\d00G/.test(cpu.name) ? 'It works with every AM5 chipset, from A620 to X870E, but boards from the first AM5 wave may need a BIOS update before they boot it.' : 'It works with every AM5 chipset, from A620 to X870E.';
  if (s === 'AM4') return /Zen 3/.test(a) ? 'It is supported natively by 500-series boards (X570, B550 and A520), and by most 400-series and many 300-series boards after a BIOS update.' : /Zen 2/.test(a) ? 'It runs on 400 and 500-series boards, and on many 300-series boards after a BIOS update.' : 'It runs on 300 and 400-series AM4 boards, but not on B550 or A520 boards.';
  if (s === 'LGA1700') return /Raptor/.test(a) ? 'It works with 700-series boards out of the box and with 600-series boards after a BIOS update.' : 'It works with every 600 and 700-series LGA1700 board.';
  if (s === 'LGA1851') return 'It works with every 800-series board: Z890, B860 and H810.';
  return /Rocket/.test(a) ? 'It works with 500-series boards and with Z490 and H470 boards after a BIOS update, but not with H410 or B460.' : 'It works with both 400 and 500-series LGA1200 boards.';
}

const unlocked = cpu => cpu.brand === 'AMD' || /K[FS]?$/.test(cpu.name);
const slugFor = cpu => L.slugify(cpu.name) + '-motherboard-compatibility';

function article(cpu, boards, ctx) {
  const N = short(cpu), sock = socket(cpu), plat = PLATFORMS[sock];
  const slug = slugFor(cpu);
  const title = pick(slug, [`Best Motherboard for the ${N}: Chipsets and BIOS`, `What Motherboard Do I Need for the ${N}?`, `${N} Motherboard Compatibility: Which Chipsets Work?`]);
  const description = `The ${N} uses the ${sock} socket and ${plat.memory.replace(/ only$/, '')} memory. See which chipsets support it, when you need a BIOS update, which tier to buy and the ${sock} boards in our catalog.`;
  const fits = boards.filter(b => b.architecture.split('·')[0].trim() === sock);
  const ocNote = cpu.brand === 'AMD'
    ? (/X3D/.test(N) ? 'X3D processors have limited manual overclocking, so there is little reason to pay for a flagship board for overclocking alone. Spend on VRM quality, connectivity and memory instead.' : 'AMD Ryzen processors can be tuned (Precision Boost Overdrive and memory overclocking) on every chipset except the budget A-series. A B-series board is the usual sweet spot.')
    : unlocked(cpu) ? `The ${N} is an unlocked K-series chip. CPU overclocking needs a Z-series board, so pair it with a Z-series board if you plan to tune it. Otherwise a B-series board is fine.` : `The ${N} is a locked processor, so a Z-series board adds little. A B-series board, with memory overclocking support, is usually the best value.`;

  const lead = `The ${N} (${family(cpu)}, ${cpu.specs['CPU cores']} cores) fits motherboards with the ${sock} socket and uses ${plat.memory}. ${answer(cpu)} Below: which chipsets work, when a BIOS update is needed, which tier is worth paying for, and boards from our catalog.`;

  const chipsetTable = table(`${sock} chipsets for the ${N}`, ['Chipset', 'Position', 'CPU overclocking'], plat.chipsets);
  const s = [];
  s.push('<section id="bios"><h2>BIOS support: check before you build</h2>');
  s.push(p(esc(plat.bios(cpu))));
  s.push(p('A board\'s CPU support list is the final word. It names the first BIOS version that supports each processor. Look it up for the exact model, including any revision number, rather than the chipset alone.'));
  s.push('</section>');

  s.push('<section id="tier"><h2>Which chipset tier is worth it?</h2>');
  s.push(p(esc(ocNote)));
  const reasons = ['<strong>Storage:</strong> count the M.2 slots you need now and later, and check which ones share bandwidth with SATA ports or the second x16 slot.', '<strong>Connectivity:</strong> Wi-Fi, Bluetooth, USB-C and 2.5 GbE vary by model more than by chipset.', '<strong>Size:</strong> ATX, Micro-ATX and Mini-ITX boards must match your case. Smaller boards have fewer slots.'];
  if (cpu.specs['CPU TDP'] >= 120 || cpu.specs['CPU cores'] >= 12) reasons.unshift(`<strong>Power delivery:</strong> with ${cpu.specs['CPU cores']} cores and a ${cpu.specs['CPU TDP']} W rating, the ${esc(N)} benefits from a board with a solid VRM and heatsinks, especially for long all-core workloads.`);
  s.push(ul(reasons));
  s.push('</section>');

  s.push('<section id="memory"><h2>Memory to pair with it</h2>');
  if (sock === 'LGA1700') s.push(p(`LGA1700 boards are built for either DDR4 or DDR5, and the two are not interchangeable. Check the model name: many DDR4 boards include "DDR4" in it. DDR5 is the better pick for a new build, while DDR4 boards make sense if you are reusing memory.`));
  else s.push(p(`The ${esc(N)} uses ${esc(plat.memory)}. Fill both channels (two sticks in the slots the manual names) and enable the memory's XMP or EXPO profile in the BIOS so it runs at its rated speed.`));
  s.push('</section>');

  if (fits.length) {
    s.push('<section id="boards"><h2>' + esc(sock) + ' boards in our catalog</h2>');
    s.push(table(`${sock} motherboards in the PC Part Performance catalog`, ['Motherboard', 'Chipset and memory', 'Form factor', 'Memory slots', 'M.2 slots', 'Max RAM'],
      fits.map(b => [`${b.brand} ${b.name}`, b.summary, b.architecture.split('·')[1].trim(), String(b.specs['DIMM slots']), String(b.specs['M.2 slots']), num(b.specs['Max RAM']) + ' GB'])));
    s.push(p('Maximum RAM depends on processor, memory configuration and BIOS. Check the manufacturer\'s compatibility list before buying large kits.'));
    s.push('</section>');
  }

  s.push('<section id="platform"><h2>Platform outlook</h2>');
  s.push(p(esc(plat.tip)));
  s.push('</section>');

  const figure = L.rankBars('mb-' + slug, `M.2 slots on ${sock} boards in our catalog`, fits.map(b => `${b.name}: ${b.specs['M.2 slots']} M.2`).join('; ') || 'No catalog boards',
    fits.length ? fits.map(b => ({ label: b.name.length > 28 ? b.name.slice(0, 27) + '…' : b.name, value: b.specs['M.2 slots'] })) : [{ label: N + ' cores', value: cpu.specs['CPU cores'] }],
    fits.length ? 'M.2' : 'cores', fits.length ? 'Number of M.2 storage slots on each catalog board (manufacturer specifications).' : 'Core count from the manufacturer specification.');

  const src = L.sources([[`${cpu.brand} ${N} specifications`, cpu.source], plat.source, ...(cpu.brand === 'AMD' ? [C.AMD_BIOS] : []), ...fits.map(b => [`${b.brand} ${b.name} specifications`, b.source])]);
  const body = [
    `<p class="lead">${esc(lead)}</p>`,
    L.contents([['bios', 'BIOS'], ['tier', 'Chipset tier'], ['memory', 'Memory'], ...(fits.length ? [['boards', 'Boards']] : []), ['platform', 'Outlook']]),
    chipsetTable,
    figure,
    ...s,
    L.trySection([['/learn/' + cpu.id + '.html', `${N} specifications`], ['/blog/choose-a-motherboard-for-your-cpu/', 'How to choose a motherboard for your CPU'], ['/blog/check-cpu-bios-support/', 'How to check CPU BIOS support'], ['/compatibility/', 'Check part compatibility'], ['/builder/', 'Plan the build in the PC builder'], ...fits.slice(0, 3).map(b => ['/learn/' + b.id + '.html', `${b.name} specifications`]), ...ctx.related(slug)]),
    L.sourceSection(src),
  ].join('\n');
  return { slug, title, description, group: 'Motherboard compatibility by processor', body, sources: src.map(([, u]) => u), keys: [cpu.id, ...fits.map(b => b.id)], kind: 'cpu-board' };
}

function articles(records, ctx) {
  const cpus = records.filter(r => r.cat === 'cpu' && PLATFORMS[socket(r)] && !/Zen 4c/.test(r.architecture));
  const boards = records.filter(r => r.cat === 'board');
  return cpus.sort((a, b) => b.year - a.year || a.name.localeCompare(b.name)).map(c => article(c, boards, ctx));
}

module.exports = { articles, slugFor };
