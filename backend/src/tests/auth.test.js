const request = require('supertest');
const { app, createUserWithToken } = require('./helpers');
const User = require('../models/User');

describe('Auth rules', () => {
  test('POST /api/auth/login succeeds with correct credentials and returns an access token', async () => {
    await User.create({ name: 'Admin', email: 'admin@test.com', password: 'Password@123', role: 'admin' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Password@123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('POST /api/auth/login rejects a wrong password with 401', async () => {
    await User.create({ name: 'Admin', email: 'admin2@test.com', password: 'Password@123', role: 'admin' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin2@test.com', password: 'WrongPassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/login rejects a non-existent email with 401 (not 404, to avoid user enumeration)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: 'Password@123' });

    expect(res.status).toBe(401);
  });

  test('A request with no Authorization header is rejected with 401 on a protected route', async () => {
    const res = await request(app).get('/api/leads');
    expect(res.status).toBe(401);
  });

  test('A request with a malformed/invalid token is rejected with 401', async () => {
    const res = await request(app).get('/api/leads').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  test('A member is rejected with 403 from an admin-only route (create user)', async () => {
    const { token } = await createUserWithToken({ name: 'Mem', email: 'mem@test.com', role: 'member' });

    const res = await request(app)
      .post('/api/auth/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Guy', email: 'new@test.com', password: 'Password@123', role: 'member' });

    expect(res.status).toBe(403);
  });

  test('An admin can successfully create a new user account', async () => {
    const { token } = await createUserWithToken({ name: 'Adm', email: 'adm@test.com', role: 'admin' });

    const res = await request(app)
      .post('/api/auth/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Guy', email: 'new2@test.com', password: 'Password@123', role: 'member' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('new2@test.com');
  });

  test('A disabled (isActive=false) user cannot authenticate even with a valid old token', async () => {
    const { user, token } = await createUserWithToken({ name: 'Gone', email: 'gone@test.com', role: 'member' });
    user.isActive = false;
    await user.save();

    const res = await request(app).get('/api/leads').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});
