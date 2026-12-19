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

const build = (pipeline, buildNumber, status, durationSeconds) => ({
  pipeline,
  buildNumber,
  status,
  durationSeconds,
  branch: 'main',
  commit: 'abcdef1',
});

describe('pipeline stats', () => {
  test('calculates success rate and average duration from finished builds', async () => {
    const pipeline = await Pipeline.create({ name: 'api', owner: user.id });
    await Build.insertMany([
      build(pipeline._id, 1, 'success', 60),
      build(pipeline._id, 2, 'success', 90),
      build(pipeline._id, 3, 'success', 120),
      build(pipeline._id, 4, 'failed', 200),
      build(pipeline._id, 5, 'running', 10),
    ]);

    const res = await agent.get(`/api/pipelines/${pipeline._id}/stats`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalBuilds).toBe(5);
    expect(res.body.data.running).toBe(1);
    expect(res.body.data.successRate).toBe(75);
    expect(res.body.data.avgDurationSeconds).toBe(118);
    expect(res.body.data.trend.map((t) => t.buildNumber)).toEqual([1, 2, 3, 4]);
  });

  test('returns empty values for a pipeline with no builds', async () => {
    const pipeline = await Pipeline.create({ name: 'api', owner: user.id });
    const res = await agent.get(`/api/pipelines/${pipeline._id}/stats`);

    expect(res.body.data.totalBuilds).toBe(0);
    expect(res.body.data.successRate).toBeNull();
    expect(res.body.data.avgDurationSeconds).toBeNull();
    expect(res.body.data.trend).toEqual([]);
  });

  test('the pipeline list carries the same summary figures', async () => {
    const pipeline = await Pipeline.create({ name: 'api', owner: user.id });
    await Build.insertMany([
      build(pipeline._id, 1, 'success', 100),
      build(pipeline._id, 2, 'failed', 100),
    ]);

    const res = await agent.get('/api/pipelines');
    const summary = res.body.data[0].summary;

    expect(summary.successRate).toBe(50);
    expect(summary.lastStatus).toBe('failed');
    expect(summary.recent).toEqual(['success', 'failed']);
  });
});
