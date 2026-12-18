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
  const expectedDigest = '5f9857ecc0712005ba4b24dfabb420b33d834ebc969be48290113e71798d478b';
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

it('uses the request-received start time when present', async (t) => {
  const app = new Koa();
  const start = process.hrtime();
  const clock = t.mock.method(process, 'hrtime');
  app.context[Symbol.for('request-received.startAt')] = start;
  app.use(responseTime());

  await request(app.callback()).get('/').expect(404);
  const usedStart = clock.mock.calls.some((call) => call.arguments[0] === start);
  assert.ok(usedStart);
});
