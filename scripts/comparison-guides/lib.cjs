'use strict';
// Shared helpers for the December 2026 comparison guide batch. Every number in
// these guides is read from the sourced catalog; nothing here invents a frame rate.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..', '..');
const dist = path.join(root, 'dist');

function catalog() {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(dist, 'data.js'), 'utf8'), context);
  return context.window.PCP_EXTRA;
}

const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const hash = value => [...String(value)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
const pick = (key, options) => options[hash(key) % options.length];
const round = (value, digits = 0) => {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
};
const num = (value, digits = 0) => round(value, digits).toLocaleString('en-US', { maximumFractionDigits: digits });
const pct = (a, b) => (b ? ((a - b) / b) * 100 : 0);
const pctText = (a, b) => {
  const p = pct(a, b);
  return Math.abs(p) < 0.5 ? 'about the same' : num(Math.abs(p)) + '% ' + (p > 0 ? 'more' : 'less');
};
const planned = new Set();
const exists = route => {
  const clean = route.split('#')[0];
  if (planned.has(clean)) return true;
  if (clean.endsWith('.html')) return fs.existsSync(path.join(dist, clean));
  return fs.existsSync(path.join(dist, clean, 'index.html'));
};
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const p = text => `<p>${text}</p>`;
const ul = items => '<ul>' + items.map(item => `<li>${item}</li>`).join('') + '</ul>';

function table(caption, columns, rows) {
  const head = columns.map(c => `<th scope="col">${esc(c)}</th>`).join('');
  const body = rows.map(([label, ...cells]) => `<tr><th scope="row">${esc(label)}</th>${cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  return `<table><caption>${esc(caption)}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

const COLORS = ['#2455cf', '#477e73', '#924e38', '#7860a3', '#9a7b18', '#3d7ea6'];

// Paired horizontal bars. metrics: [{label, unit, values:[a,b], digits}], names:[a,b]
function pairBars(id, title, desc, names, metrics, caption) {
  const rowH = 26, gap = 18, labelW = 190, barW = 300;
  let y = 30;
  const parts = [`<g font-family="system-ui" font-size="13" fill="currentColor"><text x="0" y="16">${esc(names[0])}</text><text x="${labelW + 160}" y="16">${esc(names[1])}</text></g>`,
    `<rect x="${labelW - 18}" y="6" width="12" height="12" rx="2" fill="${COLORS[0]}"/><rect x="${labelW + 142}" y="6" width="12" height="12" rx="2" fill="${COLORS[1]}"/>`];
  for (const m of metrics) {
    const max = Math.max(...m.values, 1e-9);
    parts.push(`<g font-family="system-ui" font-size="13" fill="currentColor"><text x="0" y="${y + 16}">${esc(m.label)}</text></g>`);
    m.values.forEach((value, i) => {
      const w = Math.max(2, round((value / max) * barW));
      const top = y + i * (rowH / 2 + 2);
      parts.push(`<rect x="${labelW}" y="${top}" width="${w}" height="${rowH / 2}" rx="2" fill="${COLORS[i]}"/>`);
      parts.push(`<g font-family="system-ui" font-size="12" fill="currentColor"><text x="${labelW + w + 6}" y="${top + 11}">${esc(num(value, m.digits || 0) + (m.unit ? ' ' + m.unit : ''))}</text></g>`);
    });
    y += rowH + gap;
  }
  const height = y;
  return `<figure class="research-figure expansion-figure"><svg viewBox="0 0 640 ${height}" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">${esc(title)}</title><desc id="${id}-desc">${esc(desc)}</desc>${parts.join('')}</svg><figcaption>${esc(caption)}</figcaption></figure>`;
}

// Ranked single-series bars. rows: [{label, value}]
function rankBars(id, title, desc, rows, unit, caption, digits = 0) {
  const rowH = 22, labelW = 210, barW = 330;
  const max = Math.max(...rows.map(r => r.value), 1e-9);
  const parts = [];
  rows.forEach((r, i) => {
    const y = i * (rowH + 8);
    const w = Math.max(2, round((r.value / max) * barW));
    parts.push(`<g font-family="system-ui" font-size="12" fill="currentColor"><text x="0" y="${y + 15}">${esc(r.label)}</text><text x="${labelW + w + 6}" y="${y + 15}">${esc(num(r.value, digits) + (unit ? ' ' + unit : ''))}</text></g>`);
    parts.push(`<rect x="${labelW}" y="${y + 2}" width="${w}" height="${rowH - 4}" rx="2" fill="${COLORS[i % 2 ? 1 : 0]}"/>`);
  });
  const height = rows.length * (rowH + 8);
  return `<figure class="research-figure expansion-figure"><svg viewBox="0 0 640 ${height}" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">${esc(title)}</title><desc id="${id}-desc">${esc(desc)}</desc>${parts.join('')}</svg><figcaption>${esc(caption)}</figcaption></figure>`;
}

function sources(list) {
  const unique = [];
  for (const [label, url] of list) if (url && !unique.some(([, u]) => u === url)) unique.push([label, url]);
  return unique;
}

function sourceSection(list) {
  return `<section><h2>Sources</h2><ol>${list.map(([label, url]) => `<li>${link(url, label)}</li>`).join('')}</ol></section>`;
}

function trySection(links) {
  const kept = links.filter(([href]) => href.startsWith('#') || exists(href));
  return `<section><h2>Try it</h2>${ul(kept.map(([href, text]) => link(href, text)))}</section>`;
}

function contents(sections) {
  return `<nav aria-label="Article contents">${sections.map(([id, text]) => link('#' + id, text)).join(' · ')}</nav>`;
}

module.exports = { planned, root, dist, catalog, esc, slugify, hash, pick, round, num, pct, pctText, exists, link, p, ul, table, pairBars, rankBars, sources, sourceSection, trySection, contents, COLORS };
