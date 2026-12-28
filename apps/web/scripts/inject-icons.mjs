import { readFileSync, writeFileSync } from 'node:fs';

const START = '<!-- bejonb-icon-sprite:start -->';
const END = '<!-- bejonb-icon-sprite:end -->';

const raw = readFileSync('design/upstream/rounded-paths.txt', 'utf8');
const lines = raw
  .trim()
  .split(/\r?\n/)
  .filter(Boolean);

if (lines.length !== 79) {
  throw new Error(`Expected 79 rounded icon lines, got ${lines.length}`);
}

const seen = new Set();
const symbols = lines.map((line) => {
  const sep = line.indexOf('  ');
  if (sep < 1) throw new Error(`Invalid icon line: ${line}`);
  const name = line.slice(0, sep).trim();
  const data = line.slice(sep + 2).trim();
  if (seen.has(name)) throw new Error(`Duplicate icon name: ${name}`);
  seen.add(name);
  const paths = data
    .split(' | ')
    .map((seg) => seg.trim())
    .filter(Boolean)
    .map((seg) => `<path d="${seg}" />`)
    .join('');
  return `<symbol id="i-${name}" viewBox="0 0 24 24">${paths}</symbol>`;
});

const sprite = `${START}<svg class="icon-sprite" width="0" height="0" aria-hidden="true" focusable="false">${symbols.join('')}</svg>${END}`;
const html = readFileSync('index.html', 'utf8');
const sIdx = html.indexOf(START);
const eIdx = html.indexOf(END);
if (sIdx === -1 || eIdx === -1 || eIdx < sIdx) {
  throw new Error('Missing bejonb-icon-sprite markers in index.html');
}

const updated = `${html.slice(0, sIdx)}${sprite}${html.slice(eIdx + END.length)}`;
writeFileSync('index.html', updated);
console.log(`Injected ${symbols.length} Compose Rounded symbols into index.html (${Buffer.byteLength(sprite)} bytes).`);
