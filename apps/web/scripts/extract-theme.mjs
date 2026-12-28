#!/usr/bin/env node
/**
 * Deterministic converter from Android Theme.kt to Bejonb Web design tokens.
 * No Android/Gradle tooling is used: only the pinned Kotlin source is read.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REQUIRED_ROLES = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'onSecondary',
  'secondaryContainer',
  'onSecondaryContainer',
  'tertiary',
  'onTertiary',
  'tertiaryContainer',
  'onTertiaryContainer',
  'background',
  'onBackground',
  'surface',
  'onSurface',
  'surfaceVariant',
  'onSurfaceVariant',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
  'outline',
  'outlineVariant',
];

const OPTIONAL_ROLES = ['surfaceContainerLowest'];
const STATIC_TOKENS = [
  ['--dur-1', '120ms'],
  ['--dur-2', '180ms'],
  ['--dur-3', '260ms'],
  ['--dur-4', '420ms'],
  ['--ease-standard', 'cubic-bezier(0.2, 0, 0, 1)'],
  // Spring physics pairs: stiffness (N/m-like) and damping ratio, converted by the motion kernel.
  ['--spring-snappy', '520 0.85'],
  ['--spring-standard', '380 0.85'],
  ['--spring-gentle', '280 0.9'],
  ['--spring-playful', '600 0.65'],
  ['--space-1', '4px'],
  ['--space-2', '8px'],
  ['--space-3', '12px'],
  ['--space-4', '16px'],
  ['--space-5', '20px'],
  ['--space-6', '24px'],
  ['--space-7', '28px'],
  ['--space-8', '32px'],
  ['--space-9', '36px'],
  ['--space-10', '40px'],
  ['--space-11', '44px'],
  ['--space-12', '48px'],
  // BejonbShapes.kt (14 / 18 / 24 / 28 dp).
  ['--radius-chip', '14px'],
  ['--radius-control', '18px'],
  ['--radius-card', '24px'],
  ['--radius-hero', '28px'],
  ['--target-min', '48px'],
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');
}

function toHex(colorLiteral) {
  const hex = colorLiteral.toUpperCase();
  if (!hex.startsWith('FF')) {
    throw new Error(`Expected an opaque 0xFFRRGGBB colour, got 0x${hex}`);
  }
  return `#${hex.slice(2).toLowerCase()}`;
}

function kebab(role) {
  return role.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

export function extractTheme(rawSource) {
  if (typeof rawSource !== 'string' || rawSource.trim() === '') {
    throw new Error('Theme source is empty');
  }
  const source = stripComments(rawSource);

  const palettes = new Map();
  const palettePattern =
    /private\s+val\s+(\w+)\s*=\s*(light|dark)ColorScheme\s*\(([\s\S]*?)\n\s*\)/g;
  for (const match of source.matchAll(palettePattern)) {
    const name = match[1];
    const scheme = match[2];
    const body = match[3];
    const roles = {};
    const rolePattern = /(\w+)\s*=\s*Color\(\s*0x([0-9A-Fa-f]{8})\s*\)/g;
    for (const roleMatch of body.matchAll(rolePattern)) {
      const role = roleMatch[1];
      if (REQUIRED_ROLES.includes(role) || OPTIONAL_ROLES.includes(role)) {
        roles[role] = toHex(roleMatch[2]);
      }
    }
    for (const role of REQUIRED_ROLES) {
      if (!roles[role]) {
        throw new Error(`Palette ${name} is missing required colour role ${role}`);
      }
    }
    palettes.set(name, { scheme, roles });
  }
  if (palettes.size === 0) {
    throw new Error('No private light/dark ColorScheme palettes found in Theme.kt');
  }

  const presetsBlock = source.match(
    /BejonbAccentPresets\s*(?::[^=]+)?=\s*listOf\s*\(([\s\S]*?)\n\s*\)/,
  );
  if (!presetsBlock) {
    throw new Error('BejonbAccentPresets list not found in Theme.kt');
  }
  const presetPattern =
    /BejonbAccentPreset\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*Color\(\s*0x([0-9A-Fa-f]{8})\s*\)\s*,\s*Color\(\s*0x([0-9A-Fa-f]{8})\s*\)\s*,\s*(\w+)\s*,\s*(\w+)\s*\)/g;
  const entries = [...presetsBlock[1].matchAll(presetPattern)];
  if (entries.length === 0) {
    throw new Error('No BejonbAccentPreset rows found in BejonbAccentPresets');
  }

  const accentIds = [];
  const presets = {};
  const aliases = [];
  const surfaceContainerLowest = {};
  for (const entry of entries) {
    const [, id, label, swatchLightRaw, swatchDarkRaw, lightName, darkName] = entry;
    if (id in presets) {
      throw new Error(`Duplicate accent preset id: ${id}`);
    }
    const light = palettes.get(lightName);
    const dark = palettes.get(darkName);
    if (!light) {
      throw new Error(`Preset ${id} references unknown light palette ${lightName}`);
    }
    if (!dark) {
      throw new Error(`Preset ${id} references unknown dark palette ${darkName}`);
    }
    if (light.scheme !== 'light') {
      throw new Error(`Preset ${id} light palette ${lightName} is not a lightColorScheme`);
    }
    if (dark.scheme !== 'dark') {
      throw new Error(`Preset ${id} dark palette ${darkName} is not a darkColorScheme`);
    }
    for (const scheme of ['light', 'dark']) {
      const palette = scheme === 'light' ? light : dark;
      if (!palette.roles.surfaceContainerLowest) {
        aliases.push(`${id}.${scheme}`);
      }
    }
    accentIds.push(id);
    for (const scheme of ['light', 'dark']) {
      const value = (scheme === 'light' ? light : dark).roles.surfaceContainerLowest;
      if (value) surfaceContainerLowest[`${id}.${scheme}`] = value;
    }
    const required = (roles) =>
      Object.fromEntries(REQUIRED_ROLES.map((role) => [role, roles[role]]));
    presets[id] = {
      label,
      swatchLight: toHex(swatchLightRaw),
      swatchDark: toHex(swatchDarkRaw),
      light: required(light.roles),
      dark: required(dark.roles),
    };
  }

  return { accentIds, presets, surfaceContainerLowestAliases: aliases, surfaceContainerLowest };
}

function colorBlock(selector, id, preset, scheme, explicitLowest) {
  const roles = preset[scheme];
  const lines = [`${selector} {`, '  color-scheme: ' + (scheme === 'dark' ? 'dark' : 'light') + ';'];
  for (const role of REQUIRED_ROLES) {
    lines.push(`  --md-${kebab(role)}: ${roles[role]};`);
  }
  for (const role of OPTIONAL_ROLES) {
    const value = explicitLowest[`${id}.${scheme}`] ?? 'var(--md-surface)';
    lines.push(`  --md-${kebab(role)}: ${value};`);
  }
  lines.push('}');
  return lines.join('\n');
}

export function renderCss(extracted, meta = {}) {
  const { accentIds, presets, surfaceContainerLowestAliases, surfaceContainerLowest } = extracted;
  const header = [
    '/* Generated by scripts/extract-theme.mjs from design/upstream/Theme.kt. Do not edit by hand. */',
    meta.commit
      ? `/* Source: parsinat0r/Bejonb@${meta.commit} app/src/main/kotlin/com/bejonb/ui/designsystem/Theme.kt (blob ${meta.blob ?? 'unknown'}) */`
      : '/* Source: design/upstream/Theme.kt */',
    `/* surfaceContainerLowest alias to var(--md-surface) where Android omits it: ${surfaceContainerLowestAliases.join(', ') || 'none'}. */`,
  ];
  const blocks = [header.join('\n')];

  const staticLines = [':root {', ...STATIC_TOKENS.map(([name, value]) => `  ${name}: ${value};`), '}'];
  blocks.push(staticLines.join('\n'));

  const defaultId = accentIds[0];
  blocks.push(colorBlock(':root', defaultId, presets[defaultId], 'light', surfaceContainerLowest));
  for (const id of accentIds) {
    blocks.push(colorBlock(`[data-accent="${id}"]`, id, presets[id], 'light', surfaceContainerLowest));
  }
  blocks.push(colorBlock('[data-theme="dark"]', defaultId, presets[defaultId], 'dark', surfaceContainerLowest));
  for (const id of accentIds) {
    blocks.push(
      colorBlock(`[data-accent="${id}"][data-theme="dark"]`, id, presets[id], 'dark', surfaceContainerLowest),
    );
  }
  return `${blocks.join('\n\n')}\n`;
}

function readManifestMeta(root) {
  try {
    const manifest = JSON.parse(
      readFileSync(resolve(root, 'design/upstream/MANIFEST.json'), 'utf8'),
    );
    const entry = manifest.entries?.find((item) => item.dest === 'design/upstream/Theme.kt');
    return { commit: entry?.commit ?? manifest.commit, blob: entry?.blob };
  } catch {
    return {};
  }
}

function runCli() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const input = resolve(root, process.argv[2] ?? 'design/upstream/Theme.kt');
  const cssOut = resolve(root, process.argv[3] ?? 'src/lib/theme/tokens.generated.css');
  const jsonOut = resolve(root, process.argv[4] ?? 'src/lib/theme/tokens.generated.json');

  const source = readFileSync(input, 'utf8');
  const extracted = extractTheme(source);
  const metadata = { source: 'design/upstream/Theme.kt', ...readManifestMeta(root) };
  const css = renderCss(extracted, metadata);
  const json = `${JSON.stringify({ ...metadata, ...extracted }, null, 2)}\n`;

  mkdirSync(dirname(cssOut), { recursive: true });
  mkdirSync(dirname(jsonOut), { recursive: true });
  writeFileSync(cssOut, css);
  writeFileSync(jsonOut, json);
  console.log(
    `Wrote ${accentIdsLabel(extracted)} tokens to ${cssOut.replace(`${root}/`, '')} and ${jsonOut.replace(`${root}/`, '')}`,
  );
}

function accentIdsLabel(extracted) {
  return `${extracted.accentIds.length} accent presets`;
}

const isDirectRun =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  runCli();
}
