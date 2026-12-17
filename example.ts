import console = require('node:console');
import timers = require('node:timers/promises');
import Koa = require('koa');
import responseTime = require('./index');

const { log } = console;
const app = new Koa();

app.use(responseTime({ hrtime: true }));

app.use(async (ctx, next) => {
  await next();
  await timers.setTimeout(150);
  ctx.body = 'Hello';
});

app.listen(3000);

log('listening on port 3000');
