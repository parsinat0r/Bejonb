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
