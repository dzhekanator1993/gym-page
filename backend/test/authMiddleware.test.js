const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { getAccessibleStudent } = require('../middleware/studentAccess');

process.env.JWT_SECRET = 'test-secret-for-auth-middleware';

function response() {
  return {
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
}

function mockUserLookup(user) {
  const original = User.findById;
  User.findById = () => ({ select: async () => user });
  return () => { User.findById = original; };
}

function mockProfileLookup(profile) {
  const original = StudentProfile.findOne;
  StudentProfile.findOne = () => ({ select: async () => profile });
  return () => { StudentProfile.findOne = original; };
}

test('auth uses the current database role instead of the JWT role claim', async () => {
  const restore = mockUserLookup({
    _id: { toString: () => '65a000000000000000000001' },
    username: 'Student',
    email: 'student@example.com',
    role: 'student',
    approvalStatus: 'approved',
  });
  const res = response();
  const req = {
    headers: {
      authorization: `Bearer ${jwt.sign({ sub: '65a000000000000000000001', role: 'admin' }, process.env.JWT_SECRET)}`,
    },
  };
  let nextCalled = false;

  try {
    await authMiddleware(req, res, () => { nextCalled = true; });
  } finally {
    restore();
  }

  assert.equal(nextCalled, true);
  assert.equal(req.user.role, 'student');

  const roleResponse = response();
  requireRoles('admin')(req, roleResponse, () => assert.fail('student must not pass admin authorization'));
  assert.equal(roleResponse.statusCode, 403);
});

test('trainer can access only students assigned to their account', async () => {
  const restoreUser = mockUserLookup({
    _id: { toString: () => 'student-id' },
    role: 'student',
    approvalStatus: 'approved',
  });
  const restoreProfile = mockProfileLookup({ trainerId: { toString: () => 'trainer-id' } });

  try {
    assert.ok(await getAccessibleStudent({ id: 'trainer-id', role: 'trainer' }, 'student-id'));
    assert.equal(await getAccessibleStudent({ id: 'other-trainer', role: 'trainer' }, 'student-id'), null);
    assert.ok(await getAccessibleStudent({ id: 'admin-id', role: 'admin' }, 'student-id'));
  } finally {
    restoreUser();
    restoreProfile();
  }
});

test('auth rejects missing and invalid credentials', async () => {
  const res = response();
  let nextCalled = false;
  await authMiddleware({ headers: {} }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);

  const invalidResponse = response();
  await authMiddleware(
    { headers: { authorization: 'Bearer invalid-token' } },
    invalidResponse,
    () => { nextCalled = true; },
  );
  assert.equal(invalidResponse.statusCode, 401);
  assert.equal(nextCalled, false);

  const restore = mockUserLookup(null);
  const deletedUserResponse = response();
  try {
    await authMiddleware(
      {
        headers: {
          authorization: `Bearer ${jwt.sign({ sub: '65a000000000000000000002' }, process.env.JWT_SECRET)}`,
        },
      },
      deletedUserResponse,
      () => { nextCalled = true; },
    );
  } finally {
    restore();
  }
  assert.equal(deletedUserResponse.statusCode, 401);
  assert.equal(nextCalled, false);
});

test('auth blocks accounts awaiting administrator approval', async () => {
  const restore = mockUserLookup({
    _id: { toString: () => '65a000000000000000000003' },
    username: 'Pending',
    email: 'pending@example.com',
    role: 'student',
    approvalStatus: 'pending',
  });
  const res = response();
  let nextCalled = false;
  const req = {
    headers: {
      authorization: `Bearer ${jwt.sign({ sub: '65a000000000000000000003' }, process.env.JWT_SECRET)}`,
    },
  };
  try {
    await authMiddleware(req, res, () => { nextCalled = true; });
  } finally {
    restore();
  }
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
