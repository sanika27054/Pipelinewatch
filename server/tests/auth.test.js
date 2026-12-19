const request = require('supertest');
const app = require('../src/app');
const Pipeline = require('../src/models/Pipeline');
const User = require('../src/models/User');
const db = require('./db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('user sessions', () => {
  test('registers a user, issues an HttpOnly session cookie, and returns no password data', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Pipeline Owner',
      email: 'owner@example.com',
      password: 'Str0ng-test-password!',
    });

    expect(res.status).toBe(201);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(res.body.data.email).toBe('owner@example.com');
    expect(res.body.data.passwordHash).toBeUndefined();
    expect(await User.countDocuments()).toBe(1);
  });

  test('allows login and rejects incorrect credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Pipeline Owner',
      email: 'owner@example.com',
      password: 'Str0ng-test-password!',
    });

    const account = request.agent(app);
    const login = await account.post('/api/auth/login').send({
      email: 'OWNER@example.com',
      password: 'Str0ng-test-password!',
    });
    const currentUser = await account.get('/api/auth/me');
    const invalid = await request(app).post('/api/auth/login').send({
      email: 'owner@example.com',
      password: 'wrong-password',
    });

    expect(login.status).toBe(200);
    expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(currentUser.body.data.email).toBe('owner@example.com');
    expect(invalid.status).toBe(401);

    await account.post('/api/auth/logout');
    expect((await account.get('/api/auth/me')).status).toBe(401);
  });

  test('the first registered user can access previously unowned pipelines', async () => {
    const pipeline = await Pipeline.create({ name: 'legacy-pipeline' });
    const account = request.agent(app);
    await account.post('/api/auth/register').send({
      name: 'First User',
      email: 'first@example.com',
      password: 'Str0ng-test-password!',
    });

    const res = await account.get('/api/pipelines');
    expect(res.status).toBe(200);
    expect(res.body.data.map((item) => item._id)).toContain(String(pipeline._id));
  });

  test('validates account registration input', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'invalid',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('requires uppercase, lowercase, numeric, and special characters in new passwords', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Pipeline Owner',
      email: 'owner@example.com',
      password: 'alllowercase1',
    });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch(/uppercase.*lowercase.*number.*special character/i);
  });
});
