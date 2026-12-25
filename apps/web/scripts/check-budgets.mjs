#!/usr/bin/env node
/**
 * First-transfer and lazy-route budget backstop for the built site.
 * size-limit covers the initial JS and CSS. This script checks the whole
 * first transfer and each lazy JS file against the plan's gzip budgets.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const KB = 1000;
const FIRST_TRANSFER_LIMIT = 200 * KB;
const LAZY_ROUTE_LIMIT = 20 * KB;
const LAZY_ROUTE_CEILING = 30 * KB;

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

  const assetDir = join(dist, 'assets');
  const entryScripts = new Set(
    entries.filter((entry) => entry.label === 'js').map((entry) => entry.path),
  );
  const lazyChunks = existsSync(assetDir)
    ? readdirSync(assetDir)
        .filter((name) => name.endsWith('.js'))
        .map((name) => join(assetDir, name))
        .filter((file) => !entryScripts.has(file))
    : [];

  for (const file of lazyChunks) {
    const bytes = transferBytes(file);
    console.log(`Lazy route ${format(bytes).padStart(10)}  ${file.slice(dist.length + 1)} (budget ${format(LAZY_ROUTE_LIMIT)})`);
    if (bytes > LAZY_ROUTE_LIMIT) {
      const limit = bytes > LAZY_ROUTE_CEILING ? LAZY_ROUTE_CEILING : LAZY_ROUTE_LIMIT;
      console.error(`Lazy route chunk ${file.slice(dist.length + 1)} exceeds ${format(limit)} (${format(bytes)}).`);
      failed = true;
    }
  }

  if (failed) process.exit(1);
}

main();
