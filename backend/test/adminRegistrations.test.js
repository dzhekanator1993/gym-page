const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const router = require('../routes/admin');

function routeHandlers(method, path) {
  const layer = router.stack.find((entry) => (
    entry.route
    && entry.route.path === path
    && entry.route.methods[method]
  ));
  assert.ok(layer, `${method.toUpperCase()} ${path} route exists`);
  return layer.route.stack.map((entry) => entry.handle);
}

async function invokeRoute(method, path, req) {
  const handlers = routeHandlers(method, path);
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let index = 0;
  const next = async (error) => {
    if (error) throw error;
    const handler = handlers[index];
    index += 1;
    if (handler) await handler(req, res, next);
  };

  await next();
  return res;
}

test('pending registrations are visible only to admins and omit password data', async (t) => {
  const originalFind = User.find;
  const registration = {
    _id: '65a000000000000000000001',
    username: 'New Member',
    email: 'member@example.com',
    role: 'student',
    approvalStatus: 'pending',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };
  let findCalls = 0;

  User.find = (filter) => {
    findCalls += 1;
    assert.deepEqual(filter, { approvalStatus: 'pending' });
    const query = {
      select(fields) {
        assert.equal(fields, '_id username email role approvalStatus createdAt');
        return query;
      },
      sort(sort) {
        assert.deepEqual(sort, { createdAt: 1 });
        return Promise.resolve([registration]);
      },
    };
    return query;
  };
  t.after(() => { User.find = originalFind; });

  const adminResponse = await invokeRoute('get', '/registrations', {
    user: { role: 'admin' },
  });
  assert.equal(adminResponse.statusCode, 200);
  assert.deepEqual(adminResponse.body.data, [registration]);
  assert.equal(Object.hasOwn(adminResponse.body.data[0], 'password'), false);

  const trainerResponse = await invokeRoute('get', '/registrations', {
    user: { role: 'trainer' },
  });
  assert.equal(trainerResponse.statusCode, 403);
  assert.equal(findCalls, 1);
});

test('admin can approve a pending registration as student or trainer only', async (t) => {
  const originalFindOne = User.findOne;
  const user = {
    _id: { toString: () => '65a000000000000000000002' },
    username: 'New Member',
    email: 'member@example.com',
    role: 'student',
    approvalStatus: 'pending',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    save: async () => {},
  };
  let saveCalls = 0;
  user.save = async () => { saveCalls += 1; };

  User.findOne = (filter) => {
    assert.deepEqual(filter, {
      _id: '65a000000000000000000002',
      approvalStatus: 'pending',
    });
    const query = {
      select: async (fields) => {
        assert.equal(fields, '_id username email role approvalStatus createdAt');
        return user;
      },
    };
    return query;
  };
  t.after(() => { User.findOne = originalFindOne; });

  const invalidResponse = await invokeRoute('patch', '/registrations/:id', {
    user: { role: 'admin' },
    params: { id: '65a000000000000000000002' },
    body: { role: 'admin' },
  });
  assert.equal(invalidResponse.statusCode, 400);
  assert.equal(saveCalls, 0);

  const approvedResponse = await invokeRoute('patch', '/registrations/:id', {
    user: { role: 'admin' },
    params: { id: '65a000000000000000000002' },
    body: { role: 'trainer' },
  });
  assert.equal(approvedResponse.statusCode, 200);
  assert.equal(approvedResponse.body.data.role, 'trainer');
  assert.equal(approvedResponse.body.data.approvalStatus, 'approved');
  assert.equal(Object.hasOwn(approvedResponse.body.data, 'password'), false);
  assert.equal(saveCalls, 1);
});
