#!/usr/bin/env node
/**
 * Builds PWA/app icon inputs and the walking-steps artwork from docs/brand.
 * Deterministic local sharp pipeline; no network access.
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logo = resolve(root, 'docs/brand/bejonb_logo_color.png');
const logoMono = resolve(root, 'docs/brand/bejonb_logo_mono.png');
const walkingSteps = resolve(root, 'docs/brand/img_walking_steps.png');
const iconsDir = resolve(root, 'public/icons');
const brandDir = resolve(root, 'public/brand');

const ICON_BACKGROUND = { r: 0xfb, g: 0xf8, b: 0xf7, alpha: 1 };

async function logoOnBackground(size, coverage, out) {
  const inner = Math.round(size * coverage);
  const mark = await sharp(logo)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: ICON_BACKGROUND },
  })
    .composite([{ input: mark, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(out);
}

async function run() {
  mkdirSync(iconsDir, { recursive: true });
  mkdirSync(brandDir, { recursive: true });

  // In-app artwork keeps its transparency.
  await sharp(logo)
    .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(resolve(iconsDir, 'logo-64.webp'));
  await sharp(logo)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(resolve(iconsDir, 'logo-128.webp'));
  await sharp(logoMono)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(resolve(iconsDir, 'logo-mono-128.webp'));

  // iOS home-screen icon must be opaque; 180 px is the apple-touch-icon size.
  await logoOnBackground(180, 0.72, resolve(iconsDir, 'icon-180.png'));
  await logoOnBackground(192, 0.72, resolve(iconsDir, 'icon-192.png'));
  await logoOnBackground(512, 0.72, resolve(iconsDir, 'icon-512.png'));
  // Maskable safe zone: keep the mark inside the central 60% of the canvas.
  await logoOnBackground(512, 0.6, resolve(iconsDir, 'icon-maskable-512.png'));

  const { data: mask, info } = await sharp(walkingSteps).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // The mask is composited at 12% opacity, so rounding alpha changes the result by at most one color level.
  for (let offset = 0; offset < mask.length; offset += 4) {
    mask.fill(255, offset, offset + 3);
    mask[offset + 3] = Math.round(mask[offset + 3] / 17) * 17;
  }
  await sharp(mask, { raw: info }).webp({ lossless: true, effort: 6 }).toFile(resolve(brandDir, 'walking-steps.webp'));
  console.log('Generated public/icons/* and public/brand/walking-steps.webp');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
