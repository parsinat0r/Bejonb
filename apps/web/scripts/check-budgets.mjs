#!/usr/bin/env node
/**
 * First-transfer, eager-module, and lazy-chunk budget backstop for the built site.
 * Traverses Vite's `.vite/manifest.json` static imports so hidden eager edges
 * and lazy CSS files are always accounted for.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const KB = 1000;
const FIRST_TRANSFER_LIMIT = 200 * KB;
const EAGER_JS_LIMIT = 58 * KB;
const EAGER_CSS_LIMIT = 15 * KB;
const LAZY_ROUTE_LIMIT = 20 * KB;

const TEXT_EXTENSIONS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.svg']);

function format(bytes) {
  return `${(bytes / KB).toFixed(2)} KB`;
}

function transferBytes(path) {
  const buffer = readFileSync(path);
  return TEXT_EXTENSIONS.has(extname(path)) ? gzipSync(buffer, { level: 9 }).length : buffer.length;
}

function distPath(url) {
  const pathname = url.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0];
  return join(dist, pathname.replace(/^\//, ''));
}

function initialReferences(html) {
  const refs = new Set();
  for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) refs.add(match[1]);
  for (const match of html.matchAll(/<link\b[^>]*>/g)) {
    const tag = match[0];
    const rel = /\brel="([^"]+)"/.exec(tag)?.[1] ?? '';
    if (!/^(?:stylesheet|modulepreload|preload)$/.test(rel)) continue;
    const href = /\bhref="([^"]+)"/.exec(tag)?.[1];
    if (!href || href.startsWith('data:')) continue;
    if (rel === 'preload' && !/\bas="(?:font|style|script)"/.test(tag)) continue;
    refs.add(href);
  }
  return [...refs];
}

function collectEagerFromManifest(manifest) {
  const jsFiles = new Set();
  const cssFiles = new Set();
  const visited = new Set();

  function visit(key) {
    if (visited.has(key)) return;
    visited.add(key);
    const entry = manifest[key];
    if (!entry) return;
    if (entry.file) {
      if (entry.file.endsWith('.js')) jsFiles.add(entry.file);
      else if (entry.file.endsWith('.css')) cssFiles.add(entry.file);
    }
    for (const css of entry.css ?? []) cssFiles.add(css);
    for (const imp of entry.imports ?? []) visit(imp);
  }

  for (const [key, entry] of Object.entries(manifest)) {
    if (entry?.isEntry) visit(key);
  }

  return { jsFiles: [...jsFiles].sort(), cssFiles: [...cssFiles].sort() };
}

function main() {
  const indexPath = join(dist, 'index.html');
  if (!existsSync(indexPath)) {
    console.error(`Missing ${indexPath}. Run \`pnpm build\` first.`);
    process.exit(1);
  }

  const html = readFileSync(indexPath, 'utf8');
  const entries = [
    { label: 'HTML', path: indexPath, bytes: transferBytes(indexPath) },
  ];

  for (const ref of initialReferences(html)) {
    const file = distPath(ref);
    if (!existsSync(file)) {
      console.error(`index.html references missing asset ${ref}`);
      process.exit(1);
    }
    entries.push({
      label: extname(file).slice(1).toLowerCase() || 'asset',
      path: file,
      bytes: transferBytes(file),
    });
  }

  if (!entries.some((entry) => entry.label === 'js') || !entries.some((entry) => entry.label === 'css')) {
    console.error('Built index.html does not reference an entry JS and CSS asset.');
    process.exit(1);
  }

  let failed = false;
  console.log('First transfer (HTML + CSS + JS + preloaded font):');
  let total = 0;
  for (const entry of entries) {
    total += entry.bytes;
    console.log(`  ${entry.label.padEnd(5)} ${format(entry.bytes).padStart(10)}  ${entry.path.slice(dist.length + 1)}`);
  }
  console.log(`  total ${format(total).padStart(10)}  limit ${format(FIRST_TRANSFER_LIMIT)}`);
  if (total > FIRST_TRANSFER_LIMIT) {
    console.error(`First transfer exceeds the ${format(FIRST_TRANSFER_LIMIT)} budget by ${format(total - FIRST_TRANSFER_LIMIT)}.`);
    failed = true;
  }

  const eagerPaths = new Set(entries.map((entry) => entry.path));
  const manifestPath = join(dist, '.vite', 'manifest.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const { jsFiles, cssFiles } = collectEagerFromManifest(manifest);
    let eagerJs = 0;
    let eagerCss = 0;
    console.log('Eager modules (manifest static imports, deduplicated):');
    for (const rel of jsFiles) {
      const full = join(dist, rel);
      if (!existsSync(full)) continue;
      eagerPaths.add(full);
      const bytes = transferBytes(full);
      eagerJs += bytes;
      console.log(`  js    ${format(bytes).padStart(10)}  ${rel}`);
    }
    for (const rel of cssFiles) {
      const full = join(dist, rel);
      if (!existsSync(full)) continue;
      eagerPaths.add(full);
      const bytes = transferBytes(full);
      eagerCss += bytes;
      console.log(`  css   ${format(bytes).padStart(10)}  ${rel}`);
    }
    console.log(`  js total  ${format(eagerJs).padStart(10)}  limit ${format(EAGER_JS_LIMIT)}`);
    console.log(`  css total ${format(eagerCss).padStart(10)}  limit ${format(EAGER_CSS_LIMIT)}`);
    if (eagerJs > EAGER_JS_LIMIT) {
      console.error(`Eager JS exceeds the ${format(EAGER_JS_LIMIT)} budget by ${format(eagerJs - EAGER_JS_LIMIT)}.`);
      failed = true;
    }
    if (eagerCss > EAGER_CSS_LIMIT) {
      console.error(`Eager CSS exceeds the ${format(EAGER_CSS_LIMIT)} budget by ${format(eagerCss - EAGER_CSS_LIMIT)}.`);
      failed = true;
    }
  }

  const assetDir = join(dist, 'assets');
  const lazyChunks = existsSync(assetDir)
    ? readdirSync(assetDir)
        .filter((name) => name.endsWith('.js') || name.endsWith('.css'))
        .sort()
        .map((name) => join(assetDir, name))
        .filter((file) => !eagerPaths.has(file))
    : [];

  for (const file of lazyChunks) {
    const bytes = transferBytes(file);
    const kind = file.endsWith('.css') ? 'css' : 'js';
    console.log(`Lazy ${kind.padEnd(4)} ${format(bytes).padStart(10)}  ${file.slice(dist.length + 1)} (budget ${format(LAZY_ROUTE_LIMIT)})`);
    if (bytes > LAZY_ROUTE_LIMIT) {
      console.error(`Lazy asset ${file.slice(dist.length + 1)} exceeds ${format(LAZY_ROUTE_LIMIT)} (${format(bytes)}).`);
      failed = true;
    }
  }

  if (failed) process.exit(1);
}

main();
