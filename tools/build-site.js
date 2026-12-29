#!/usr/bin/env node
/* Build a static deploy folder: discover demos, generate customer social tags, copy site to dist. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
execFileSync(process.execPath, [path.join(__dirname, 'build-demo-catalog.js')], { cwd: ROOT, stdio: 'inherit' });
execFileSync(process.execPath, [path.join(__dirname, 'build-customer-meta.js')], { cwd: ROOT, stdio: 'inherit' });
execFileSync(process.execPath, [path.join(__dirname, 'embed-local-preview-data.js')], { cwd: ROOT, stdio: 'inherit' });
fs.rmSync(DIST, { recursive: true, force: true });
const ignored = new Set(['.git', '.github', 'node_modules', 'dist', 'tools']);
function copy(source, target) {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) copy(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}
copy(ROOT, DIST);
console.log(`Static site built successfully in ${path.relative(ROOT, DIST)}/.`);
