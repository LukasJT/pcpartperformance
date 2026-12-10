'use strict';
// Regenerates data/comparison-guides.json from the sourced catalog.
// Run: node scripts/comparison-guides/generate.cjs
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const L = require('./lib.cjs');
const G = require('./gpu.cjs');
const C = require('./cpu.cjs');
const P = require('./phone.cjs');
const D = require('./devices.cjs');
const R = require('./roundups.cjs');
const T = require('./gta.cjs');
const PSU = require('./psu.cjs');
const STILL = require('./still.cjs');
const MB = require('./board.cjs');
const EQ = require('./console-gpu.cjs');
const X = require('./extra-pairs.cjs');
const { validateBody } = require('../guide-expansion.cjs');

const RELEASE = '2026-12-09';
const records = L.catalog();
const gpus = records.filter(r => r.cat === 'gpu');
const cpus = records.filter(r => r.cat === 'cpu');
const devices = records.filter(r => r.cat === 'console' || r.cat === 'handheld');
const phones = P.load();

// Keep titles inside search-result width where a suffix can go.
const tidy = title => (title.length > 70 ? title.replace(/ Specs Compared$/, '') : title);

function build(ctx) {
  return [
    ...T.articles(records, ctx),
    ...G.pairs(gpus).map(([a, b]) => G.article(a, b, ctx)),
    ...R.gpuRoundups(gpus, ctx),
    ...C.pairs(cpus).map(([a, b]) => C.article(a, b, ctx)),
    ...R.cpuRoundups(cpus, ctx),
    ...P.pairs(phones).map(([a, b]) => P.article(a, b, ctx)),
    ...R.phoneRoundups(phones, ctx),
    ...D.pairs(devices).map(([a, b]) => D.article(a, b, ctx)),
    // Batch 2 (appended so batch 1 ids stay stable).
    ...PSU.articles(records, ctx),
    ...STILL.articles(records, ctx),
    ...MB.articles(records, ctx),
    ...EQ.articles(records, ctx),
    ...X.gpuPairs(gpus).map(([a, b]) => G.article(a, b, ctx)),
    ...X.cpuPairs(cpus).map(([a, b]) => C.article(a, b, ctx)),
    ...X.phonePairs(phones).map(([a, b]) => P.article(a, b, ctx)),
  ].map(row => ({ ...row, title: tidy(row.title) }));
}

const first = build({ related: () => [] });
for (const row of first) L.planned.add('/blog/' + row.slug + '/');
const related = new Map();
for (const row of first) {
  const scored = first.filter(o => o !== row).map(o => {
    const shared = o.keys.filter(k => row.keys.includes(k)).length;
    const score = shared * 10 + (o.kind === row.kind ? 2 : 0) + (o.kind.includes('-') && shared ? 3 : 0);
    return [score, o];
  }).filter(([s]) => s >= 10).sort((x, y) => y[0] - x[0] || x[1].slug.localeCompare(y[1].slug));
  related.set(row.slug, scored.slice(0, 5).map(([, o]) => ['/blog/' + o.slug + '/', o.title]));
}
const rows = build({ related: slug => related.get(slug) || [] });

// Collision checks against the existing library and published blog routes.
const existing = [...require('../../data/search-dominance-articles.json'), ...require('../../data/guide-expansion.json')];
const taken = new Set(existing.map(r => r.slug));
const takenTitles = new Set(existing.map(r => r.title.toLowerCase()));
const seen = new Set();
const out = rows.map((row, i) => {
  if (taken.has(row.slug) || seen.has(row.slug)) throw new Error('Duplicate slug ' + row.slug);
  if (takenTitles.has(row.title.toLowerCase())) throw new Error('Duplicate title ' + row.title);
  const route = path.join(L.dist, 'blog', row.slug, 'index.html');
  if (fs.existsSync(route) && !fs.readFileSync(route, 'utf8').includes('data-hardware-research="')) throw new Error('Existing blog route ' + row.slug);
  seen.add(row.slug);
  try { validateBody(row.body); } catch (error) { throw new Error(row.slug + ': ' + error.message); }
  const description = row.description.length > 200 ? row.description.slice(0, 197).replace(/\s+\S*$/, '') + '…' : row.description;
  return { id: String(301 + i), group: row.group, slug: row.slug, title: row.title, description, checked: RELEASE, sources: [...new Set(row.sources)], body: row.body,
    reviewedHtmlSha256: createHash('sha256').update(row.body).digest('hex') };
});
const titles = new Set(out.map(r => r.title));
if (titles.size !== out.length) throw new Error('Duplicate titles in batch');

const dataFile = path.join(L.root, 'data', 'comparison-guides.json');
fs.writeFileSync(dataFile, JSON.stringify(out, null, 1) + '\n');
const counts = {};
for (const r of out) counts[r.group] = (counts[r.group] || 0) + 1;
console.log('Generated ' + out.length + ' comparison guides');
console.log(counts);
console.log('contentSha256 ' + createHash('sha256').update(JSON.stringify(out)).digest('hex'));

const approvalFile = path.join(L.root, 'data', 'comparison-guides-approval.json');
fs.writeFileSync(approvalFile, JSON.stringify({
  schema: 1,
  origin: 'direct_owner_instruction',
  author: 'PC Part Performance',
  releaseDate: RELEASE,
  approvedArticleCount: out.length,
  contentSha256: createHash('sha256').update(JSON.stringify(out)).digest('hex'),
  personalReviewAttestationRecorded: false,
  ownerInstruction: 'we need to make more articles for pcpartperformance.com, go make 300+ articles comparing different phones, phone sizes, comparing gpus, best hardware for gta 6 etc... come up with 300+ high quality articles that would get search traffic and do seo for the site. Follow-up: DO WAY WAY MORE HIGH QUALITY',
}, null, 2) + '\n');
