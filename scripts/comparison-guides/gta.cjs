'use strict';
const L = require('./lib.cjs');
const { esc, p, ul, table, link } = L;

const S = {
  rockstar: ['Rockstar’s GTA VI game and platform listing', 'https://www.rockstargames.com/VI'],
  platforms: ['Rockstar platform, edition and Remote Play support', 'https://support.rockstargames.com/articles/4QfG4FmZCf5W1gS8jy4UVT/grand-theft-auto-vi-platform-editions-and-versions'],
  install: ['Rockstar console installation requirements', 'https://support.rockstargames.com/articles/M6h7B5fJZMwG1dnzQkt4Z/grand-theft-auto-vi-installation-requirements'],
  publisher: ['Take-Two fiscal Q2 2027 release schedule', 'https://ir.take2games.com/node/32676/pdf'],
  cloud: ['Xbox Wire: GTA VI on Xbox Cloud Gaming from November 19', 'https://news.xbox.com/en-us/2026/11/10/grand-theft-auto-6-comes-to-xbox-cloud-gaming-november-19/'],
  pushsquare: ['Push Square launch test and interview with Rockstar technology staff', 'https://www.pushsquare.com/news/2026/11/ps5-pro-is-not-powerful-enough-to-run-gta-6-at-60fps-rockstar-explains-frame-rate-decision'],
  psgame: ['PlayStation’s GTA VI listing (PS5 Pro Enhanced)', 'https://www.playstation.com/en-us/games/grand-theft-auto-vi/'],
  pspro: ['Sony PS5 Pro graphics and upscaling capabilities', 'https://www.playstation.com/en-us/ps5/ps5-pro/'],
  seriesx: ['Xbox Series X hardware specifications', 'https://www.xbox.com/en-us/consoles/xbox-series-x'],
  seriess: ['Xbox Series S hardware specifications', 'https://www.xbox.com/en-us/consoles/xbox-series-s'],
  ps5: ['Sony PS5 system architecture details', 'https://blog.playstation.com/archive/2020/03/18/unveiling-new-details-of-playstation-5-hardware-technical-specs/'],
  remote: ['Sony Remote Play setup for PC and Mac', 'https://www.playstation.com/en-gb/support/games/playstation-remote-play-on-pc-and-mac/'],
  wc: ['Windows Central Xbox Series X launch review', 'https://www.windowscentral.com/gaming/xbox/grand-theft-auto-6-xbox-review'],
  df: ['Digital Foundry Xbox Series X|S technical review video', 'https://www.youtube.com/watch?v=F3lxGD8HX2k'],
  thegamer: ['TheGamer report on Take-Two takedown notices for unofficial PC ports', 'https://www.thegamer.com/gta-6-pc-port-confirmed/'],
  hypebeast: ['Hypebeast report on Take-Two’s GitHub takedown notices (December 2026)', 'https://hypebeast.com/2026/12/take-two-confirms-grand-theft-auto-6-pc-release'],
  steam: ['Valve guidance on Steam platform availability', 'https://help.steampowered.com/en/faqs/view/29ED-68C9-0171-2BA8'],
  techscale: ['TechSpot November 2026 CPU and GPU scaling tests', 'https://www.techspot.com/review/3193-gpu-for-budget-pc-scaling-test/'],
};

const steps = (title, rows) => `<figure class="research-figure expansion-figure"><figcaption>${esc(title)}</figcaption><ol class="research-steps">${rows.map(([a, b, c]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span><small>${esc(c)}</small></li>`).join('')}</ol></figure>`;
const cite = keys => keys.map(k => S[k]);
const make = (slug, title, description, lead, sections, links, srcKeys, extra = '') => ({
  slug, title, description, group: 'GTA VI hardware decisions', kind: 'gta', keys: [],
  body: [`<p class="lead">${esc(lead)}</p>`, extra, L.contents(sections.map(([id, h]) => [id, h])), ...sections.map(([id, h, html]) => `<section id="${id}"><h2>${esc(h)}</h2>${html}</section>`), L.trySection(links), L.sourceSection(L.sources(cite(srcKeys)))].filter(Boolean).join('\n'),
  sources: cite(srcKeys).map(([, u]) => u),
});

function articles(records, ctx) {
  const r = id => records.find(x => x.id === id);
  S.ps5 = ['Sony PS5 hardware specifications', r('ps5').source];
  S.seriesx = ['Xbox Series X hardware specifications', r('seriesx').source];
  S.seriess = ['Xbox Series S hardware specifications', r('seriess').source];
  const out = [];
  const status = table('GTA VI platform status, December 9, 2026', ['Platform', 'Status', 'Basis'], [
    ['PS5 and PS5 Pro', 'Released November 19, 2026', 'Rockstar and PlayStation listings'],
    ['Xbox Series X and Series S', 'Released November 19, 2026', 'Rockstar platform listing'],
    ['Xbox Cloud Gaming', 'Available from launch', 'Xbox Wire announcement'],
    ['Windows PC', 'Not announced; no date or requirements', 'Rockstar and Take-Two listings name consoles only'],
    ['PS4 / Xbox One (native)', 'Not listed', 'Rockstar platform listing'],
  ]);
  out.push(make('is-gta-6-coming-to-pc-status-december-2026', 'Is GTA 6 Coming to PC? What Is Actually Confirmed (December 2026)',
    'GTA 6 launched on PS5 and Xbox Series X|S. Here is what Rockstar and Take-Two have and have not confirmed about a PC version, release date and system requirements.',
    'As of December 9, 2026, Rockstar has not announced a PC version of GTA VI, a PC release date or PC system requirements. The game launched on November 19, 2026 for PS5 and Xbox Series X|S, and Xbox Cloud Gaming streams it to other devices.',
    [['official', 'What the official sources say', p('Rockstar’s game page and platform support article list PlayStation 5 and Xbox Series X|S. Take-Two’s published release schedule lists the same consoles. Neither names a Windows version, so any PC date you see is unofficial.')],
     ['signals', 'The takedown notices', p('In early December, outlets including TheGamer and Hypebeast reported that Take-Two filed copyright takedown notices against repositories claiming to offer unofficial GTA VI PC ports, with wording that referred to Take-Two’s own commercial release. Some coverage reads that as evidence a PC version is planned. It is a reasonable inference, but a legal notice is not a release announcement: it carries no date, price or hardware requirements.')],
     ['history', 'Why PC usually comes later', p('Rockstar has released previous games on consoles first and on PC later. That pattern is why PC players are waiting rather than evidence of a specific date. Treat any precise window as speculation until Rockstar publishes it.')],
     ['plan', 'What PC players can do now', ul(['Play now through a console or Xbox Cloud Gaming if you do not want to wait.', 'Do not buy PC hardware solely for GTA VI until official requirements exist.', 'Ignore “GTA VI PC download” offers: there is no legitimate PC build to download.'])]],
    [['/blog/gta-vi-pc-system-requirements-evidence/', 'GTA VI PC requirements: what Rockstar has confirmed'], ['/blog/gta-6-pc-download-scams-fake-ports/', 'How to spot fake GTA 6 PC downloads'], ['/blog/best-console-for-gta-6-ps5-pro-series-x-series-s/', 'Best console for GTA 6'], ...ctx.related('is-gta-6-coming-to-pc-status-december-2026')],
    ['rockstar', 'platforms', 'publisher', 'cloud', 'thegamer', 'hypebeast'], status));

  out.push(make('gta-6-pc-download-scams-fake-ports', 'GTA 6 PC Downloads Are Fake: How to Spot Unofficial Ports, Keys and Malware',
    'There is no official GTA 6 PC version. Learn how fake GTA VI downloads, Steam keys and “ports” work, the warning signs, and what to do if you ran one.',
    'Rockstar has not released GTA VI for PC, so every “GTA 6 PC download”, early-access build or cheap PC key is unofficial. Reports in December 2026 described Take-Two issuing takedown notices against repositories offering such ports, and fake downloads are a common way to spread malware.',
    [['signs', 'Warning signs', ul(['Any download outside an official store page published by Rockstar.', 'Archives that ask you to disable antivirus, run a “crack” or “unlocker”, or enter a password from a video description.', 'Steam, Epic or Rockstar Launcher keys sold for a PC version that does not exist on the official platform list.', 'Videos showing “PC gameplay” that is actually captured from a console or a cloud stream.'])],
     ['check', 'How to check a listing', p('Compare any store listing with Rockstar’s platform support page. Valve’s help pages explain how a Steam product page shows the platforms a game supports; a listing that does not match Rockstar’s list is not a native PC copy.')],
     ['ran', 'If you already ran a fake installer', ul(['Disconnect from the internet and run a full scan with up-to-date security software.', 'From a different, clean device, change passwords for email, Steam, Rockstar and banking accounts, and enable two-factor authentication.', 'Check your accounts for unknown logins or purchases.', 'If in doubt, back up personal files and reinstall Windows.'])],
     ['legit', 'Legitimate ways to play now', p('You can play GTA VI on PS5, PS5 Pro, Xbox Series X or Series S, or stream it with Xbox Cloud Gaming on supported devices. PS5 owners can also use PlayStation Remote Play to stream their own console to a PC or Mac.')]],
    [['/blog/is-gta-6-coming-to-pc-status-december-2026/', 'Is GTA 6 coming to PC?'], ['/blog/gta-vi-verify-real-pc-store-listing-platform/', 'Verify a GTA VI PC store listing'], ['/blog/gta-vi-ps5-remote-play-windows-mac-setup/', 'Stream a PS5 copy to Windows or Mac'], ...ctx.related('gta-6-pc-download-scams-fake-ports')],
    ['platforms', 'rockstar', 'steam', 'thegamer', 'hypebeast', 'cloud', 'remote'], steps('Before you download anything', [['Check the platform list', 'Rockstar names PS5 and Xbox Series X|S', 'No PC listed = no PC download'], ['Check the store', 'Only official storefront pages', 'Never archives or “cracks”'], ['Check the account', 'Unknown logins or purchases', 'Change passwords from a clean device']])));

  const ps5 = r('ps5'), sx = r('seriesx'), ss = r('seriess'), pro = r('ps5pro');
  const consoleTable = table('Console hardware for GTA VI (manufacturer specifications)', ['Console', 'CPU', 'Memory', 'GPU compute', 'Storage'], [
    ['PS5', `${ps5.specs['CPU cores']} cores / ${ps5.specs['CPU threads']} threads`, ps5.specs.Memory + ' GB', ps5.specs['GPU FP32'] + ' TFLOPS', ps5.specs['Storage capacity'] + ' GB (original model)'],
    ['PS5 Pro', `${pro.specs['CPU cores']} cores / ${pro.specs['CPU threads']} threads`, pro.specs.Memory + ' GB', 'Upgraded GPU (see Sony)', pro.specs['Storage capacity'] + ' GB'],
    ['Xbox Series X', `${sx.specs['CPU cores']} cores / ${sx.specs['CPU threads']} threads`, sx.specs.Memory + ' GB', sx.specs['GPU FP32'] + ' TFLOPS', sx.specs['Storage capacity'] + ' GB'],
    ['Xbox Series S', `${ss.specs['CPU cores']} cores / ${ss.specs['CPU threads']} threads`, ss.specs.Memory + ' GB', ss.specs['GPU FP32'] + ' TFLOPS', ss.specs['Storage capacity'] + ' GB'],
  ]);
  out.push(make('best-console-for-gta-6-ps5-pro-series-x-series-s', 'Best Console for GTA 6: PS5 vs PS5 Pro vs Xbox Series X vs Series S',
    'Which console should you buy for GTA 6? Hardware specs, what launch reviews found on PS5 Pro and Xbox, storage needs and value for each option.',
    'All four current consoles run GTA VI natively. Launch coverage reports a 30 FPS target even on PS5 Pro, with Rockstar attributing the limit to the game’s simulation workload, so the more expensive consoles mainly buy image quality rather than a higher frame rate.',
    [['specs', 'The hardware', consoleTable + p('The PS5, PS5 Pro and Series X share eight-core, 16-thread CPUs and 16 GB of memory. The Series S has 10 GB and a much smaller GPU. Sony describes the PS5 Pro’s upgraded GPU and PSSR upscaling; PlayStation lists GTA VI as PS5 Pro Enhanced.')],
     ['launch', 'What launch reviews found', p('Push Square’s launch test reported a 30 FPS target on PS5 Pro, and in the same report Rockstar staff tied higher frame-rate limits to CPU-side simulation and said the extra GPU power went to visual fidelity. Windows Central’s Xbox review was conducted mainly on Series X; Digital Foundry’s video covers Series X and Series S. Read those for image-quality differences rather than assuming spec ratios.')],
     ['pick', 'Which to buy', ul(['<strong>PS5 Pro</strong>: the sharpest image on PlayStation if budget allows; it will not double the frame rate in this game.', '<strong>PS5 or Series X</strong>: the balanced choice; pick the ecosystem where your friends and other games are.', '<strong>Series S</strong>: the cheapest way to play natively, at lower resolution and with limited storage.', '<strong>No console</strong>: Xbox Cloud Gaming streams the game if your connection is good.'])],
     ['storage', 'Plan for storage', p('Check Rockstar’s console installation requirements for the required free space. A 512 GB Series S fills quickly, and PS5 owners can add an M.2 SSD if they need more room.')]],
    [['/blog/gta-vi-ps5-pro-30-fps-launch-performance-mode/', 'Is GTA VI 30 or 60 FPS on PS5 Pro?'], ['/blog/gta-vi-series-s-vs-series-x-review-hardware-evidence/', 'GTA VI on Series S vs Series X'], ['/blog/playstation-5-vs-xbox-series-x/', 'PS5 vs Xbox Series X specs'], ['/blog/gta-vi-console-install-size-storage/', 'GTA VI install size and storage'], ...ctx.related('best-console-for-gta-6-ps5-pro-series-x-series-s')],
    ['psgame', 'pspro', 'pushsquare', 'wc', 'df', 'platforms', 'install', 'ps5', 'seriesx', 'seriess']));

  out.push(make('gta-6-buy-ps5-or-wait-for-pc', 'Should You Buy a PS5 for GTA 6 or Wait for the PC Version?',
    'A practical decision guide: console cost now versus waiting for an unannounced PC version, with what to consider if you already own a gaming PC.',
    'If you want to play GTA VI soon, a console or Xbox Cloud Gaming is the only official route: no PC version has been announced. Waiting makes sense only if you are happy to play later and already own, or planned to buy, a capable gaming PC.',
    [['now', 'Reasons to buy a console now', ul(['You want to play at the same time as friends and avoid spoilers.', 'You have no gaming PC, or your PC is old enough that a future PC version would need a big upgrade anyway.', 'You will use the console for other games too.'])],
     ['wait', 'Reasons to wait', ul(['You already have a recent gaming PC and prefer mouse and keyboard, mods or higher frame rates.', 'You are fine waiting an unknown period: Rockstar has not given a PC date.', 'You would rather not pay for the game twice.'])],
     ['middle', 'Middle options', p('Xbox Cloud Gaming streams the game without a console purchase, though image quality and latency depend on your connection. If someone in your household owns a PS5, Remote Play can stream it to a PC or Mac on the same network.')],
     ['hardware', 'Do not upgrade your PC yet', p('Without official PC requirements, buying a new graphics card or CPU for GTA VI is guesswork. If your PC struggles in games you already play, upgrade for those games now; otherwise wait for Rockstar’s requirements and independent tests.')]],
    [['/blog/pc-upgrade-before-gta-vi-buy-when-workload-proven/', 'Should you upgrade your PC before GTA VI specs arrive?'], ['/blog/best-console-for-gta-6-ps5-pro-series-x-series-s/', 'Best console for GTA 6'], ['/blog/is-gta-6-coming-to-pc-status-december-2026/', 'GTA 6 PC status'], ...ctx.related('gta-6-buy-ps5-or-wait-for-pc')],
    ['platforms', 'publisher', 'cloud', 'remote', 'techscale'], steps('Three ways to decide', [['Play now', 'PS5, PS5 Pro, Series X or Series S', 'Official today'], ['Stream', 'Xbox Cloud Gaming or PS5 Remote Play', 'Needs a fast connection'], ['Wait for PC', 'No date or requirements announced', 'Unknown timeline']])));

  const gpuIds = ['rtx3060', 'rtx4060', 'rtx4060ti16', 'rtx4070', 'rtx5060ti16', 'rtx5070', 'rx7600', 'rx7800xt', 'rx9060xt16', 'rx9070xt', 'arcb580', 'gtx1660s'];
  const gpus = gpuIds.map(r);
  const gpuTbl = table('Common GPUs: video memory and bandwidth (manufacturer specifications)', ['Graphics card', 'VRAM', 'Bandwidth'], gpus.map(g => [g.name.replace('GeForce ', '').replace('Radeon ', ''), g.specs.Memory + ' GB', g.specs['Memory bandwidth'] + ' GB/s']));
  out.push(make('best-gpu-for-gta-6-pc-what-to-plan', 'Best GPU for GTA 6 on PC: What You Can (and Can’t) Plan Before Requirements Exist',
    'There are no official GTA 6 PC requirements yet. Here is how console hardware compares with common GPUs, why VRAM matters for big open worlds, and when to buy.',
    'Nobody can name the best GPU for GTA VI on PC yet: Rockstar has published no PC version or requirements. What you can do is understand the console baseline, avoid low-VRAM cards for a long-term purchase, and wait for official requirements and independent benchmarks before buying specifically for this game.',
    [['baseline', 'The console baseline', p(`The PS5 and Xbox Series X each have 16 GB of memory shared between CPU and GPU, with ${ps5.specs['Memory bandwidth']} GB/s listed for the PS5. A PC splits that between system RAM and the graphics card’s own VRAM. Console GPU TFLOPS figures cannot be compared directly with PC cards from other architectures, so they are not a reliable shortcut to a PC equivalent.`)],
     ['vram', 'Why VRAM is the safest early criterion', p('Large open-world games stream lots of texture and geometry data. Cards with 8 GB increasingly need reduced texture settings in demanding recent releases, so if you are buying a GPU now that you hope will last into a future PC release, 12 GB or more is the more future-proof choice.') + gpuTbl],
     ['wait', 'When to buy', p('If your current card handles your games today, waiting costs nothing: by the time a PC version arrives, prices and options will have moved. When Rockstar publishes requirements, compare their stated resolution and frame-rate target, then look for independent benchmarks with your exact card.')]],
    [['/blog/gta-vi-pc-system-requirements-evidence/', 'GTA VI PC requirements: what Rockstar has confirmed'], ['/blog/gpus-with-12gb-vram/', '12 GB graphics cards compared'], ['/blog/gpus-with-16gb-vram-or-more/', 'Graphics cards with 16 GB or more'], ['/blog/1440p-gaming-vram-title-preset-target-budget/', '1440p VRAM budget guide'], ...ctx.related('best-gpu-for-gta-6-pc-what-to-plan')],
    ['rockstar', 'platforms', 'ps5', 'seriesx', 'techscale'].concat([]), ''));
  out[out.length - 1].sources.push(...gpus.map(g => g.source));
  out[out.length - 1].body = out[out.length - 1].body.replace('</ol></section>', gpus.map(g => `<li>${link(g.source, g.name + ' specifications')}</li>`).join('') + '</ol></section>');

  out.push(make('best-cpu-for-gta-6-console-launch-evidence', 'Best CPU for GTA 6: What the Console Launch Tells Us About CPU Load',
    'Rockstar tied GTA 6’s 30 FPS console target to simulation workload. Here is what that suggests about CPUs for a future PC version, without guessing requirements.',
    'At launch, Rockstar staff told Push Square that higher frame-rate limits on PS5 Pro came from the game’s simulation workload rather than graphics alone. That is a notable hint that GTA VI is CPU-heavy, but it is not a PC requirement, and the right CPU for a future PC version cannot be named until Rockstar publishes specifications.',
    [['consoles', 'The console CPUs', p('The PS5, PS5 Pro and Xbox Series X|S all use eight-core, 16-thread AMD CPUs. A dense open world with many simulated characters and vehicles loads the CPU every frame regardless of resolution, which is why a faster GPU alone could not lift the frame target.')],
     ['pc', 'What it means for PC players', ul(['Very old four-core CPUs are the most likely to struggle with a game designed around eight-core consoles.', 'Modern six- and eight-core desktop chips run at far higher clocks than console CPUs, but the actual requirement is unknown.', 'Large-cache gaming CPUs, such as AMD X3D models, tend to help in simulation-heavy games, though that is a general pattern rather than a GTA VI measurement.'])],
     ['advice', 'Advice', p('Do not replace a CPU purely for GTA VI today. If your processor already limits frame rates in games you play now, upgrade for those games; then reassess when official PC requirements and benchmarks exist.')]],
    [['/blog/amd-x3d-cpus-compared/', 'Every AMD X3D CPU compared'], ['/blog/intel-quad-core-to-modern-upgrade/', 'Upgrading from a quad-core Intel CPU'], ['/blog/cpu-or-gpu-upgrade-for-gaming/', 'CPU or GPU upgrade for gaming?'], ...ctx.related('best-cpu-for-gta-6-console-launch-evidence')],
    ['pushsquare', 'ps5', 'seriesx', 'platforms', 'techscale'], steps('What is known about CPU load', [['Console CPUs', '8 cores / 16 threads', 'PS5, PS5 Pro, Series X|S'], ['Launch target', '30 FPS on PS5 Pro', 'Rockstar cites simulation workload'], ['PC requirement', 'Not published', 'Wait for Rockstar']])));

  out.push(make('can-you-play-gta-6-on-steam-deck-rog-ally-laptop', 'Can You Play GTA 6 on Steam Deck, ROG Ally or a Laptop?',
    'GTA 6 is not on PC, so it cannot be installed on a Steam Deck, ROG Ally or laptop. Here are the official ways to stream it to those devices instead.',
    'Not natively: GTA VI has no PC version, so there is nothing to install on a Steam Deck, ROG Ally, Legion Go or gaming laptop. You can still play on those screens by streaming, either from Xbox Cloud Gaming or from your own PS5 with Remote Play.',
    [['cloud', 'Xbox Cloud Gaming', p('Xbox announced GTA VI for Xbox Cloud Gaming from launch day. Cloud play runs the game on Microsoft’s servers and streams video to your device, so it needs a qualifying subscription, a supported browser or app, and a fast, stable connection. Check Xbox’s current device and subscription requirements before buying.')],
     ['remote', 'PS5 Remote Play', p('If you own a PS5 copy, Sony’s Remote Play app streams your console to a Windows PC or Mac. Rockstar’s platform article covers Remote Play support. Performance depends on your home network; a wired connection for the console helps.')],
     ['avoid', 'What to avoid', p('Any website or video offering a GTA VI build for Steam Deck or Windows handhelds is unofficial, and such downloads are a common malware route.')]],
    [['/blog/gta-vi-ps5-remote-play-windows-mac-setup/', 'Set up PS5 Remote Play for GTA VI'], ['/blog/gta-6-pc-download-scams-fake-ports/', 'Fake GTA 6 PC downloads'], ['/blog/steam-deck-oled-vs-rog-ally-x/', 'Steam Deck OLED vs ROG Ally X'], ...ctx.related('can-you-play-gta-6-on-steam-deck-rog-ally-laptop')],
    ['platforms', 'cloud', 'remote', 'rockstar'], steps('Ways to play on a handheld or laptop screen', [['Native install', 'Not possible', 'No PC version exists'], ['Xbox Cloud Gaming', 'Streams from Microsoft servers', 'Subscription and fast internet'], ['PS5 Remote Play', 'Streams your own console', 'Works best on a strong home network']])));
  return out;
}

module.exports = { articles };
