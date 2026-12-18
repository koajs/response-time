import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { globSync, mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { it } from 'node:test';

const name = 'koa-response-time';

it('supports both CommonJS paths and the documented TypeScript import', () => {
  using consumer = mkdtempDisposableSync(resolve('node_modules/pack-check-'));
  const root = unpack(consumer.path);
  const require = createRequire(join(consumer.path, 'consumer.cjs'));
  const middleware = require(name);

  assert.equal(require.resolve(name), join(root, 'index.js'));
  assert.equal(require(`${name}/index.js`), middleware);
  assert.equal(typeof middleware(), 'function');
  assert.equal(require(`${name}/package.json`).types, 'index.d.ts');
  assert.deepEqual(readFileSync(join(root, 'index.js')), readFileSync('dist/index.js'));
  assert.deepEqual(readFileSync(join(root, 'index.d.ts')), readFileSync('dist/index.d.ts'));
  checkTypeScriptExample(consumer.path, root);
});

function unpack(directory: string) {
  const args = [
    'pack',
    '--offline',
    '--loglevel=error',
    '--cache',
    directory,
    '--pack-destination',
    directory,
  ];
  execFileSync('npm', args);
  const archives = globSync('*.tgz', { cwd: directory });
  assert.equal(archives.length, 1, 'Expected npm pack to produce exactly one tarball');
  const archive = join(directory, archives[0]);
  const root = join(directory, 'node_modules', name);
  mkdirSync(root, { recursive: true });
  execFileSync('tar', ['-xzf', archive, '-C', root, '--strip-components=1']);
  return root;
}

function checkTypeScriptExample(directory: string, root: string) {
  const readme = readFileSync(join(root, 'Readme.md'), 'utf8');
  const example = readme.match(/```ts\r?\n([\s\S]*?)\r?\n```/)?.[1];
  assert.ok(example, 'Expected a TypeScript example in the packed Readme.md');

  const file = join(directory, 'consumer.cts');
  writeFileSync(file, example);
  const args = ['--ignoreConfig', '--noEmit', '--strict', '--module', 'nodenext', file];
  execFileSync('npm', ['exec', '--offline', '--', 'tsc', ...args], { stdio: 'inherit' });
}
