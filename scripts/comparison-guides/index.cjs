'use strict';
// Publication module for the December 2026 comparison guide batch (guides 301+).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const records = require('../../data/comparison-guides.json');
const approval = require('../../data/comparison-guides-approval.json');
const { validateBody } = require('../guide-expansion.cjs');

function validate(rows, permission) {
  assert.equal(permission.schema, 1);
  assert.equal(permission.origin, 'direct_owner_instruction');
  assert.equal(permission.author, 'PC Part Performance');
  assert(permission.ownerInstruction.trim());
  assert.match(permission.releaseDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(rows.length, permission.approvedArticleCount);
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'), permission.contentSha256, 'Comparison guide content changed; regenerate the approval record');
  rows.forEach((row, i) => {
    assert.equal(row.id, String(301 + i));
    assert.match(row.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert(row.title && row.description && row.group);
    assert.equal(createHash('sha256').update(row.body).digest('hex'), row.reviewedHtmlSha256);
    assert(row.checked <= permission.releaseDate);
    assert(row.sources.length && row.sources.every(url => new URL(url).protocol === 'https:'));
    try { validateBody(row.body); } catch (error) { throw new Error(row.slug + ': ' + error.message); }
  });
  return rows;
}

const readable = day => new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day));
const time = day => `<time datetime="${day}">${readable(day)}</time>`;

function render(row, esc, author, directory, groupId) {
  return `<article class="master-article hardware-research-article hardware-guide-expansion" data-hardware-research="${row.id}"><header>
    <p class="research-collection"><a href="${directory}#${groupId}">${esc(row.group)}</a></p>
    <h1>${esc(row.title)}</h1><p class="master-byline">By <a href="/about/">${esc(author)}</a> · ${time(approval.releaseDate)}</p>
    </header>${row.body}
    <p class="master-citations">Specifications come from the manufacturer sources linked above, as recorded in the PC Part Performance catalog. Calculated figures are labelled. Research and writing prepared with AI assistance.</p>
  </article>`;
}

// Adds "head-to-head" links from product pages to the guides that compare them.
function linkProducts(root, rows, esc) {
  const byPage = new Map();
  const productHref = /href="(\/learn\/[a-z0-9-]+\.html|\/phones\/[a-z0-9-]+\/)"/g;
  for (const row of rows) {
    const tryBlock = row.body.match(/<section><h2>Try it<\/h2>[\s\S]*?<\/section>/);
    if (!tryBlock) continue;
    for (const [, href] of tryBlock[0].matchAll(productHref)) {
      if (!byPage.has(href)) byPage.set(href, []);
      byPage.get(href).push(row);
    }
  }
  let pages = 0;
  for (const [href, list] of byPage) {
    const file = href.endsWith('.html') ? path.join(root, href) : path.join(root, href, 'index.html');
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8').replace(/<section class="master-library" data-comparison-links>[\s\S]*?<\/section>/g, '');
    if (!html.includes('</main>')) continue;
    const items = list.slice(0, 12).map(row => `<li><a href="/blog/${row.slug}/">${esc(row.title)}</a></li>`).join('');
    fs.writeFileSync(file, html.replace('</main>', `<section class="master-library" data-comparison-links><h2>Comparisons and guides</h2><ul>${items}</ul></section></main>`));
    pages += 1;
  }
  return pages;
}

module.exports = { records, approval, validate, render, linkProducts };
