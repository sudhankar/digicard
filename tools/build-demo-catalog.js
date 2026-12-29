#!/usr/bin/env node
/* DIGICARD demo catalogue builder.
 * Scans all demo.json files within the demos folder and writes data/demos.json. Run after adding demo folders.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const DEMOS = path.join(ROOT, 'demos');
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'demo-categories.json'), 'utf8'));
const categoryMap = new Map(categories.map(item => [item.id, item]));
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.toLowerCase() === 'demo.json') files.push(full);
  }
}
walk(DEMOS);
const ids = new Set();
const demos = files.map(file => {
  const item = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!item.id || !item.name || !item.category) throw new Error(`Missing id/name/category in ${path.relative(ROOT, file)}`);
  if (!categoryMap.has(item.category)) throw new Error(`Unknown category "${item.category}" in ${path.relative(ROOT, file)}`);
  if (ids.has(item.id)) throw new Error(`Duplicate demo id: ${item.id}`);
  ids.add(item.id);
  const folder = path.dirname(file);
  const indexPath = path.join(folder, 'index.html');
  const url = item.url || (fs.existsSync(indexPath) ? path.relative(ROOT, indexPath).split(path.sep).join('/') : '');
  if (!url || !fs.existsSync(path.join(ROOT, url))) throw new Error(`Missing demo index.html for ${item.id} (${url || path.relative(ROOT, file)})`);
  const category = categoryMap.get(item.category);
  return { ...category, ...item, url };
}).sort((a,b) => a.name.localeCompare(b.name));
const output = { generatedAt: new Date().toISOString(), categories, demos };
fs.writeFileSync(path.join(ROOT, 'data', 'demos.json'), JSON.stringify(output, null, 2) + '\n');
console.log(`DIGICARD demo catalogue generated: ${demos.length} demos across ${categories.length} categories.`);
