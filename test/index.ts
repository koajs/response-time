import assert = require('node:assert/strict');
import crypto = require('node:crypto');
import fs = require('node:fs');
import test = require('node:test');
import Koa = require('koa');
import request = require('supertest');
import responseTime = require('../index');

const previous: (options?: {
  hrtime?: boolean;
}) => Koa.Middleware = require('koa-response-time-previous');
const { describe, it } = test;
const versions = { current: responseTime, '2.1.0': previous };

it('emits index.js with the expected SHA-256 digest', () => {
  const expectedDigest = 'a2a03cb91973684787234393e3cb8e7a9791c8957da3b9ad79723cdc6e296e9e';
  const compiled = fs.readFileSync(require.resolve('../index'));
  const digest = crypto.hash('sha256', compiled);
  assert.equal(digest, expectedDigest);
});

Object.entries(versions).forEach(([version, middleware]) => {
  describe(version, () => {
    it('rounds to milliseconds by default', async (t) => {
      t.mock.method(process, 'hrtime', () => [0, 12_987_654]);
      const app = new Koa();
      app.use(middleware());

      await request(app.callback()).get('/').expect('x-response-time', '13ms').expect(404);
    });

    it('preserves fractional milliseconds with hrtime enabled', async (t) => {
      t.mock.method(process, 'hrtime', () => [0, 12_987_654]);
      const app = new Koa();
      app.use(middleware({ hrtime: true }));

      await request(app.callback()).get('/').expect('x-response-time', '12.987654ms').expect(404);
    });
  });
});

it('uses a custom header name', async () => {
  const app = new Koa();
  app.use(responseTime({ header: 'Response-Time' }));

  await request(app.callback())
    .get('/')
    .expect('response-time', /^\d+ms$/)
    .expect(404);
});

it('measures from its own clock, ignoring a request-received start time', async (t) => {
  const app = new Koa();
  app.context[Symbol.for('request-received.startAt')] = [0, 0] as [number, number];
  // Elapsed derives from whatever start it passes, so a reused context start would read ~1000ms.
  t.mock.method(process, 'hrtime', (start?: [number, number]) =>
    start ? [1 - start[0], 12_987_654 - start[1]] : [1, 0],
  );
  app.use(responseTime());

  await request(app.callback()).get('/').expect('x-response-time', '13ms').expect(404);
});
