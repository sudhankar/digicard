#!/usr/bin/env node
/* DIGICARD demo catalogue + crawler-readable social metadata builder.
 * Scans nested demo.json files under demos/, writes data/demos.json, and static
 * Open Graph/Twitter tags into every demo index.html. This is required because
 * WhatsApp/Facebook crawlers often do not execute client-side JavaScript.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const DEMOS = path.join(ROOT, 'demos');
const configText = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8');
const siteMatch = configText.match(/SITE_URL:\s*["']([^"']+)["']/);
if (!siteMatch) throw new Error('Could not read SITE_URL from js/config.js');
const SITE_ROOT = siteMatch[1].replace(/\/$/, '') + '/';
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'demo-categories.json'), 'utf8'));
const categoryMap = new Map(categories.map(item => [item.id, item]));
const files = [];
const esc = value => String(value || '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.toLowerCase() === 'demo.json') files.push(full);
  }
}
function mimeFor(file) {
  const ext = path.extname(file).toLowerCase();
  return ({'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp'}[ext] || 'image/jpeg');
}
function writeSocialMeta({ htmlPath, item, category, pageUrl }) {
  const fallback = category.group === 'event'
    ? 'assets/og-cards/events-share-v2.jpg'
    : `assets/og-cards/${item.category}-share-v2.jpg`;
  const imagePath = item.ogImage || (fs.existsSync(path.join(ROOT, fallback)) ? fallback : 'assets/og-cards/computer-shop-share-v2.jpg');
  const isAbsolute = /^https?:\/\//i.test(imagePath);
  const imageUrl = isAbsolute ? imagePath : new URL(imagePath.replace(/^\/+/, ''), SITE_ROOT).href;
  if (!isAbsolute) {
    const localImage = path.join(ROOT, imagePath.replace(/^\/+/, ''));
    if (!fs.existsSync(localImage)) throw new Error(`Missing OG image for ${item.id}: ${imagePath}`);
  }
  const title = item.ogTitle || item.name;
  const description = item.ogDescription || item.description || category.description || 'Explore this DIGICARD website demo.';
  const imageAlt = item.ogImageAlt || `${title} — DIGICARD website preview`;
  const block = `<!-- DIGICARD DEMO SOCIAL META START -->\n` +
    `<title>${esc(title)} | DIGICARD Demo</title>\n` +
    `<meta name="description" content="${esc(description)}">\n` +
    `<link rel="canonical" href="${esc(pageUrl)}">\n` +
    `<meta property="og:site_name" content="DIGICARD">\n` +
    `<meta property="og:type" content="website">\n` +
    `<meta property="og:url" content="${esc(pageUrl)}">\n` +
    `<meta property="og:title" content="${esc(title)}">\n` +
    `<meta property="og:description" content="${esc(description)}">\n` +
    `<meta property="og:image" content="${esc(imageUrl)}">\n` +
    `<meta property="og:image:secure_url" content="${esc(imageUrl)}">\n` +
    `<meta property="og:image:type" content="${mimeFor(imagePath)}">\n` +
    `<meta property="og:image:width" content="1200">\n` +
    `<meta property="og:image:height" content="630">\n` +
    `<meta property="og:image:alt" content="${esc(imageAlt)}">\n` +
    `<meta name="twitter:card" content="summary_large_image">\n` +
    `<meta name="twitter:title" content="${esc(title)}">\n` +
    `<meta name="twitter:description" content="${esc(description)}">\n` +
    `<meta name="twitter:image" content="${esc(imageUrl)}">\n` +
    `<meta name="twitter:image:alt" content="${esc(imageAlt)}">\n` +
    `<!-- DIGICARD DEMO SOCIAL META END -->`;
  let html = fs.readFileSync(htmlPath, 'utf8');
  const marker = /<!-- DIGICARD DEMO SOCIAL META START -->[\s\S]*?<!-- DIGICARD DEMO SOCIAL META END -->/;
  if (marker.test(html)) html = html.replace(marker, block);
  else {
    // Remove previous manually-authored OG/Twitter/canonical/title/description tags before inserting one canonical block.
    html = html.replace(/<meta\s+(?:property|name)="(?:og:[^"]+|twitter:[^"]+|description)"[^>]*>\s*/gi, '');
    html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '');
    html = html.replace(/<title>[\s\S]*?<\/title>\s*/i, '');
    if (!html.includes('</head>')) throw new Error(`Missing </head> in ${path.relative(ROOT, htmlPath)}`);
    html = html.replace('</head>', `${block}\n</head>`);
  }
  fs.writeFileSync(htmlPath, html);
}
walk(DEMOS);
const ids = new Set();
let metaCount = 0;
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
  const pageUrl = new URL(url.replace(/^\/+/, ''), SITE_ROOT).href;
  writeSocialMeta({ htmlPath: indexPath, item, category, pageUrl });
  metaCount++;
  return { ...category, ...item, url };
}).sort((a,b) => a.name.localeCompare(b.name));
const output = { generatedAt: new Date().toISOString(), categories, demos };
fs.writeFileSync(path.join(ROOT, 'data', 'demos.json'), JSON.stringify(output, null, 2) + '\n');
console.log(`DIGICARD demo catalogue generated: ${demos.length} demos across ${categories.length} categories.`);
console.log(`Static Open Graph + Twitter metadata generated for ${metaCount} demo pages.`);
