const LRI = '\u2066';
const PDI = '\u2069';

const LATIN_RUN = /[A-Za-z][A-Za-z0-9 \t\n\v\f\r\-_/+&.,:()]*[A-Za-z0-9)]|[A-Za-z]/g;
// Task 1.2 also isolates ASCII-only numbers and clock fragments in Persian text.
const MIXED_RUN = new RegExp(`${LATIN_RUN.source}|[0-9]+(?:[.:/-][0-9]+)*`, 'g');

export function bidiIsolate(value: string): string {
  const runs = /\p{Script=Arabic}/u.test(value) ? MIXED_RUN : LATIN_RUN;
  const isolate = (plain: string) => plain.replace(runs, (run) => `${LRI}${run}${PDI}`);

  let result = '';
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === LRI) {
      if (depth === 0) {
        result += isolate(value.slice(start, index));
        start = index;
      }
      depth++;
    } else if (value[index] === PDI && depth > 0) {
      depth--;
      if (depth === 0) {
        result += value.slice(start, index + 1);
        start = index + 1;
      }
    }
  }
  const tail = value.slice(start);
  return result + (depth === 0 ? isolate(tail) : tail);
}
