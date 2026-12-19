const request = require('supertest');
const app = require('../src/app');
const Pipeline = require('../src/models/Pipeline');
const Build = require('../src/models/Build');
const db = require('./db');
const register = require('./auth').register;

beforeAll(db.connect);
let agent;
let user;
beforeEach(async () => {
  agent = request.agent(app);
  user = await register(agent);
});
afterEach(db.clear);
afterAll(db.close);

async function seed() {
  const pipeline = await Pipeline.create({ name: 'api', owner: user.id });
  const docs = Array.from({ length: 25 }, (_, i) => ({
    pipeline: pipeline._id,
    buildNumber: i + 1,
    status: i % 5 === 0 ? 'failed' : 'success',
    branch: i % 2 === 0 ? 'main' : 'develop',
    commit: 'abcdef1',
    durationSeconds: 60,
  }));
  await Build.insertMany(docs);
  return pipeline;
}

describe('builds list', () => {
  test('paginates results', async () => {
    const pipeline = await seed();
    const res = await agent.get(`/api/builds?pipeline=${pipeline._id}&page=3&limit=10`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.pagination).toEqual({ page: 3, limit: 10, total: 25, pages: 3 });
  });

  test('filters by status', async () => {
    const pipeline = await seed();
    const res = await agent.get(`/api/builds?pipeline=${pipeline._id}&status=failed`);

    expect(res.body.pagination.total).toBe(5);
    expect(res.body.data.every((b) => b.status === 'failed')).toBe(true);
  });

  test('filters by branch', async () => {
    const pipeline = await seed();
    const res = await agent.get(`/api/builds?pipeline=${pipeline._id}&branch=develop`);

    expect(res.body.pagination.total).toBe(12);
  });

  test('puts the newest build first', async () => {
    const pipeline = await seed();
    const res = await agent.get(`/api/builds?pipeline=${pipeline._id}&limit=3`);

    expect(res.body.data[0].buildNumber).toBe(25);
  });

  test('rejects an unknown status filter', async () => {
    const res = await agent.get('/api/builds?status=exploded');

    expect(res.status).toBe(400);
  });

  test('returns a single build and 404 for a missing one', async () => {
    const pipeline = await seed();
    const list = await agent.get(`/api/builds?pipeline=${pipeline._id}&limit=1`);
    const found = await agent.get(`/api/builds/${list.body.data[0]._id}`);
    const missing = await agent.get('/api/builds/64b7f0f0f0f0f0f0f0f0f0f0');

    expect(found.status).toBe(200);
    expect(missing.status).toBe(404);
  });

  test('does not disclose another account’s builds', async () => {
    const pipeline = await seed();
    const build = await Build.findOne({ pipeline: pipeline._id });
    const outsider = request.agent(app);
    await register(outsider, { email: 'other@example.com' });

    const list = await outsider.get(`/api/builds?pipeline=${pipeline._id}`);
    const detail = await outsider.get(`/api/builds/${build._id}`);

    expect(list.body.pagination.total).toBe(0);
    expect(detail.status).toBe(404);
  });
});
