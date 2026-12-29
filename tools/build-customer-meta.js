#!/usr/bin/env node
/* Builds crawler-readable Open Graph and Twitter metadata from each customer config.json. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const configText = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8');
const siteMatch = configText.match(/SITE_URL:\s*["']([^"']+)["']/);
const SITE = (siteMatch ? siteMatch[1] : 'https://example.com').replace(/\/$/, '') + '/';
const esc = value => String(value || '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let count = 0;
for (const route of ['b','web','e']) {
  const routeDir = path.join(ROOT, route);
  if (!fs.existsSync(routeDir)) continue;
  for (const entry of fs.readdirSync(routeDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === '_template') continue;
    const folder = path.join(routeDir, entry.name);
    const configPath = path.join(folder, 'config.json');
    const htmlPath = path.join(folder, 'index.html');
    if (!fs.existsSync(configPath) || !fs.existsSync(htmlPath)) continue;
    const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const title = data.metaTitle || data.businessName || data.eventTitle || 'DIGICARD Client Page';
    const description = data.metaDescription || data.description || 'A digital business identity powered by DIGICARD.';
    const image = data.ogImage ? new URL(data.ogImage, SITE).href : new URL('assets/og-card-template.png', SITE).href;
    if (!/^https?:\/\//i.test(image)) throw new Error(`OG image must resolve to HTTP(S): ${route}/${entry.name}`);
    const url = new URL(`${route}/${entry.name}/`, SITE).href;
    const block = `<!-- DIGICARD GENERATED SEO START -->\n<title>${esc(title)}</title>\n<meta name="description" content="${esc(description)}">\n<link rel="canonical" href="${esc(url)}">\n<meta property="og:type" content="website">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(description)}">\n<meta property="og:url" content="${esc(url)}">\n<meta property="og:image" content="${esc(image)}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${esc(title)}">\n<meta name="twitter:description" content="${esc(description)}">\n<meta name="twitter:image" content="${esc(image)}">\n<!-- DIGICARD GENERATED SEO END -->`;
    let html = fs.readFileSync(htmlPath, 'utf8');
    const region = /<!-- DIGICARD GENERATED SEO START -->[\s\S]*?<!-- DIGICARD GENERATED SEO END -->/;
    if (region.test(html)) html = html.replace(region, block);
    else html = html.replace('</head>', `  ${block}\n</head>`);
    fs.writeFileSync(htmlPath, html);
    count++;
  }
}
console.log(`Customer social metadata generated for ${count} client pages.`);
