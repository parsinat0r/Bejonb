import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('enforces the 20 KB gzip budget per lazy file', () => {
  const root = mkdtempSync(join(tmpdir(), 'bejonb-budget-'));
  try {
    mkdirSync(join(root, 'scripts'));
    mkdirSync(join(root, 'dist', 'assets'), { recursive: true });
    const check = join(root, 'scripts', 'check-budgets.mjs');
    copyFileSync('scripts/check-budgets.mjs', check);
    writeFileSync(join(root, 'dist', 'index.html'), '<script src="/assets/index.js"></script><link rel="stylesheet" href="/assets/index.css">');
    const asset = (file: string, content: string) => writeFileSync(join(root, 'dist', 'assets', file), content);
    asset('index.js', 'export {};');
    asset('index.css', 'body { margin: 0; }');
    asset('Plan.js', `export default "${randomBytes(12_000).toString('base64')}";`);
    asset('Editor.js', `export default "${randomBytes(12_000).toString('base64')}";`);
    const run = () => spawnSync(process.execPath, [check], { encoding: 'utf8' });
    expect(run().status).toBe(0);
    asset('Plan.js', `export default "${randomBytes(22_000).toString('base64')}";`);
    const oversized = run();
    expect(oversized.status).toBe(1);
    expect(oversized.stderr).toMatch(/Plan\.js.*20\.00 KB/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('traverses Vite manifest static imports, deduplicates eager assets, and checks lazy CSS', () => {
  const root = mkdtempSync(join(tmpdir(), 'bejonb-budget-manifest-'));
  try {
    mkdirSync(join(root, 'scripts'));
    mkdirSync(join(root, 'dist', 'assets'), { recursive: true });
    mkdirSync(join(root, 'dist', '.vite'), { recursive: true });
    const check = join(root, 'scripts', 'check-budgets.mjs');
    copyFileSync('scripts/check-budgets.mjs', check);
    writeFileSync(
      join(root, 'dist', 'index.html'),
      '<script src="/assets/index.js"></script><link rel="stylesheet" href="/assets/index.css">',
    );
    const asset = (file: string, content: string) => writeFileSync(join(root, 'dist', 'assets', file), content);
    asset('index.js', 'import "./shared.js";');
    asset('shared.js', 'export const a = 1;');
    asset('hidden.js', 'export const h = 2;');
    asset('index.css', 'body { margin: 0; }');
    asset('shared.css', '.s { color: red; }');
    asset('Lazy.js', 'export const l = 3;');
    asset('Lazy.css', '.l { display: block; }');
    writeFileSync(
      join(root, 'dist', '.vite', 'manifest.json'),
      JSON.stringify({
        'index.html': {
          file: 'assets/index.js',
          isEntry: true,
          imports: ['_shared.js', '_hidden.js'],
          css: ['assets/index.css'],
        },
        '_shared.js': {
          file: 'assets/shared.js',
          css: ['assets/shared.css'],
        },
        '_hidden.js': {
          file: 'assets/hidden.js',
        },
        'src/Lazy.svelte': {
          file: 'assets/Lazy.js',
          isDynamicEntry: true,
          css: ['assets/Lazy.css'],
        },
      }),
    );

    const run = () => spawnSync(process.execPath, [check], { encoding: 'utf8' });
    const res = run();
    expect(res.status).toBe(0);
    // Prints eager module totals including static edges not listed in index.html
    expect(res.stdout).toMatch(/Eager modules/i);
    expect(res.stdout).toContain('assets/hidden.js');
    expect(res.stdout).toContain('assets/shared.css');
    // Checks lazy CSS too
    expect(res.stdout).toContain('assets/Lazy.css');

    // Now make a hidden static edge exceed the 58 KB eager JS budget
    asset('hidden.js', `export default "${randomBytes(60_000).toString('base64')}";`);
    const hiddenFail = run();
    expect(hiddenFail.status).toBe(1);
    expect(hiddenFail.stderr).toMatch(/eager|hidden|58\.00 KB/i);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('rejects a lazy CSS file exceeding 20 KB gzip', () => {
  const root = mkdtempSync(join(tmpdir(), 'bejonb-budget-css-'));
  try {
    mkdirSync(join(root, 'scripts'));
    mkdirSync(join(root, 'dist', 'assets'), { recursive: true });
    const check = join(root, 'scripts', 'check-budgets.mjs');
    copyFileSync('scripts/check-budgets.mjs', check);
    writeFileSync(
      join(root, 'dist', 'index.html'),
      '<script src="/assets/index.js"></script><link rel="stylesheet" href="/assets/index.css">',
    );
    writeFileSync(join(root, 'dist', 'assets', 'index.js'), 'export {};');
    writeFileSync(join(root, 'dist', 'assets', 'index.css'), 'body { margin: 0; }');
    writeFileSync(
      join(root, 'dist', 'assets', 'Lazy.css'),
      `.x::after { content: "${randomBytes(22_000).toString('base64')}"; }`,
    );
    const run = () => spawnSync(process.execPath, [check], { encoding: 'utf8' });
    const res = run();
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/Lazy\.css.*20\.00 KB/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
