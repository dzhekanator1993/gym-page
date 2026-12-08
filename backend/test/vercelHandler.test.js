const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { after, before, test } = require('node:test');

const originalMongoUri = process.env.MONGO_URI;
const originalJwtSecret = process.env.JWT_SECRET;
delete process.env.MONGO_URI;
process.env.JWT_SECRET = 'test-secret-with-at-least-32-bytes';

const handler = require('../../api/index');
const server = createServer(handler);
let baseUrl;

before(async () => {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

  if (originalMongoUri === undefined) delete process.env.MONGO_URI;
  else process.env.MONGO_URI = originalMongoUri;

  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

test('Vercel handler dispatches rewritten API paths and reports missing database config', async () => {
  const url = new URL('/api/index', baseUrl);
  url.searchParams.set('__path', '/api/health');

  const response = await fetch(url);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { message: 'Service temporarily unavailable' });
});

test('Vercel handler rejects paths outside the API before dispatch', async () => {
  const url = new URL('/api/index', baseUrl);
  url.searchParams.set('__path', '/not-api/health');

  const response = await fetch(url);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { message: 'Invalid API route' });
});
