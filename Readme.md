# koa-response-time

[![Node.js CI](https://github.com/koajs/response-time/actions/workflows/node.js.yml/badge.svg)](https://github.com/koajs/response-time/actions/workflows/node.js.yml)

X-Response-Time middleware for [koa](https://github.com/koajs/koa).

The timer starts when the middleware runs, so mount it as early as you can. Earlier versions reused a
start time that the [request-received](https://github.com/cabinjs/request-received) middleware stores
on the context under `Symbol.for('request-received.startAt')`; koa never sets that symbol, so it is no
longer read.

## Installation

```sh
npm install koa-response-time
```

## Usage

Basic usage:

```js
const Koa = require('koa');
const responseTime = require('koa-response-time');
const app = new Koa();

app.use(responseTime());
```

Set `hrtime` to `true` to keep fractional milliseconds. Use `header` to change the header name.

```js
app.use(responseTime({ hrtime: true }));
```

Sample response header with `hrtime = false` (default):

```
X-Response-Time: 153ms
```

Sample response header with `hrtime = true`:

```
X-Response-Time: 153.123581ms
```

TypeScript declarations are included.

```ts
import Koa = require('koa');
import responseTime = require('koa-response-time');

const app = new Koa();
app.use(responseTime({ header: 'Response-Time', hrtime: true }));
```

## Note

Best to `.use()` at the _top_ before any other middleware,
to wrap all subsequent middleware.

## Development

Use Node 26 and run `npm ci`, then `npm test`. TypeScript 7 builds the package.
The tests compare the SHA-256 digest of `dist/index.js` with the fixed value in `test/index.ts`.
They also run the same timing tests against the build and npm release 2.1.0.

Run `npm run test:package` to check the local npm tarball. The test type-checks the TypeScript
example above and verifies that `require('koa-response-time')` and
`require('koa-response-time/index.js')` load the same middleware.
The build generates `index.js` and `index.d.ts` at the package root. Git ignores both files.

## License

MIT
