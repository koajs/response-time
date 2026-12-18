import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { format } from 'oxfmt';
import config from '../.oxfmtrc.json' with { type: 'json' };

const file = 'dist/index.js';
const emitted = await readFile(file, 'utf8');
const topLevelBreaks = /\n(?=module\.exports = |const |\/\*\*)/g;
const spaced = emitted.replace(topLevelBreaks, '\n\n');
const { code, errors } = await format(file, spaced, config);

if (errors.length) {
  throw new AggregateError(errors, 'Could not format the compiled middleware');
}

await writeFile(file, code);
await copyFile(file, 'index.js');
await copyFile('dist/index.d.ts', 'index.d.ts');
