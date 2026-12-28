import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const assetDir = 'dist/assets';

describe('audio stays out of the JavaScript import graph', () => {
  it('has a production build with JS chunks to inspect', () => {
    expect(existsSync(assetDir), 'run pnpm build before pnpm test').toBe(true);
    const chunks = readdirSync(assetDir).filter((name) => name.endsWith('.js'));
    expect(chunks.length).toBeGreaterThan(0);
  });

  it('never references audio files from built JS chunks', () => {
    const chunks = readdirSync(assetDir).filter((name) => name.endsWith('.js'));
    const audioReference = /(?:^|["'`(\s/])audio\/|\.(?:mp3|m4a|aac|wav|ogg|opus)(?:["'`?#)\s]|$)/i;
    for (const chunk of chunks) {
      const source = readFileSync(join(assetDir, chunk), 'utf8');
      expect(source, chunk).not.toMatch(audioReference);
    }
  });
});
