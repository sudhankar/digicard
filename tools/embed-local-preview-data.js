#!/usr/bin/env node
/* Embed the current product, pricing and demo JSON into index.html.
 * This allows the root storefront to preview from file:// when opened directly.
 * Hosted deployments continue to fetch the separate JSON files as usual.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', name), 'utf8'));
const demosFile = read('demos.json');
const bundle = {
  products: read('products.json'),
  pricing: read('pricing.json'),
  categories: demosFile.categories || read('demo-categories.json'),
  demos: demosFile.demos || []
};
const json = JSON.stringify(bundle).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\\u2028/g, '\\u2028').replace(/\\u2029/g, '\\u2029');
const file = path.join(ROOT, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const start = '<!-- DIGICARD_LOCAL_DATA_START -->';
const end = '<!-- DIGICARD_LOCAL_DATA_END -->';
if (!html.includes(start) || !html.includes(end)) throw new Error('Local preview data markers are missing in index.html');
const block = `${start}\n  <script type="application/json" id="digicard-local-preview-data">${json}</script>\n  ${end}`;
html = html.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
fs.writeFileSync(file, html);
console.log(`Embedded local preview data: ${bundle.products.length} products, ${bundle.pricing.length} packages, ${bundle.demos.length} demos.`);
