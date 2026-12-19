const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Pipeline = require('../src/models/Pipeline');
const Build = require('../src/models/Build');
const db = require('./db');
const register = require('./auth').register;
const { sign } = require('./helpers');

beforeAll(db.connect);
let agent;
beforeEach(async () => {
  agent = request.agent(app);
  await register(agent);
});
afterEach(db.clear);
afterAll(db.close);

const create = (body) => agent.post('/api/pipelines').send(body);

describe('pipelines API', () => {
  test('creates a pipeline without leaking the webhook secret', async () => {
    const res = await create({ name: 'api-service', repoUrl: 'https://github.com/acme/api' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('api-service');
    expect(res.body.data.webhookSecret).toBeUndefined();
  });

  test('rejects a missing name with a field error', async () => {
    const res = await create({ repoUrl: 'https://github.com/acme/api' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors[0].field).toBe('name');
  });

  test('rejects an invalid repository URL', async () => {
    const res = await create({ name: 'api-service', repoUrl: 'not a url' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('repoUrl');
  });

  test('rejects duplicate names regardless of case', async () => {
    await create({ name: 'api-service' });
    const res = await create({ name: 'API-Service' });

    expect(res.status).toBe(409);
  });

  test('lists pipelines with a summary', async () => {
    await create({ name: 'api-service' });
    const res = await agent.get('/api/pipelines');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].summary.total).toBe(0);
  });

  test('updates a pipeline', async () => {
    const { body } = await create({ name: 'api-service' });
    const res = await agent
      .put(`/api/pipelines/${body.data._id}`)
      .send({ name: 'api-service-v2', description: 'Public API' });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('api-service-v2');
  });

  test('returns 404 for an unknown or malformed id', async () => {
    const unknown = await agent.get(`/api/pipelines/${new mongoose.Types.ObjectId()}`);
    const malformed = await agent.get('/api/pipelines/not-an-id');

    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(404);
  });

  test('deleting a pipeline removes its builds', async () => {
    const { body } = await create({ name: 'api-service' });
    const id = body.data._id;
    await agent.post(`/api/pipelines/${id}/simulate`);
    expect(await Build.countDocuments({ pipeline: id })).toBe(1);

    const res = await agent.delete(`/api/pipelines/${id}`);

    expect(res.status).toBe(204);
    expect(await Build.countDocuments({ pipeline: id })).toBe(0);
  });

  test('never exposes webhook secrets and allows an owner to rotate one', async () => {
    const { body } = await create({ name: 'api-service' });
    const res = await agent.get(`/api/pipelines/${body.data._id}/webhook`);
    const stored = await Pipeline.findById(body.data._id).select('+webhookSecret');

    expect(res.status).toBe(200);
    expect(res.body.data.secret).toBeUndefined();
    expect(res.body.data.url).toContain(`/api/webhooks/${body.data._id}`);

    const rotated = await agent.post(`/api/pipelines/${body.data._id}/webhook/rotate`);
    expect(rotated.status).toBe(200);
    expect(rotated.body.data.secret).toHaveLength(64);
    expect((await agent.get(`/api/pipelines/${body.data._id}/webhook`)).body.data.secret).toBeUndefined();

    const raw = JSON.stringify({
      status: 'success',
      branch: 'main',
      commit: 'a1b2c3d',
      durationSeconds: 30,
    });
    const revoked = await request(app)
      .post(`/api/webhooks/${body.data._id}`)
      .set('Content-Type', 'application/json')
      .set('x-pipelinewatch-signature', sign(stored.webhookSecret, raw))
      .send(raw);
    const accepted = await request(app)
      .post(`/api/webhooks/${body.data._id}`)
      .set('Content-Type', 'application/json')
      .set('x-pipelinewatch-signature', sign(rotated.body.data.secret, raw))
      .send(raw);
    expect(revoked.status).toBe(401);
    expect(accepted.status).toBe(201);
  });

  test('requires a session and prevents another account from accessing a pipeline', async () => {
    const { body } = await create({ name: 'api-service' });
    const outsider = request.agent(app);
    await register(outsider, { email: 'other@example.com' });

    expect((await request(app).get('/api/pipelines')).status).toBe(401);
    expect((await outsider.get(`/api/pipelines/${body.data._id}`)).status).toBe(404);
    expect((await outsider.get(`/api/pipelines/${body.data._id}/stats`)).status).toBe(404);
    expect((await outsider.get(`/api/pipelines/${body.data._id}/webhook`)).status).toBe(404);
    expect((await outsider.post(`/api/pipelines/${body.data._id}/webhook/rotate`)).status).toBe(404);
    expect((await outsider.post(`/api/pipelines/${body.data._id}/simulate`)).status).toBe(404);
    expect((await outsider.put(`/api/pipelines/${body.data._id}`).send({ name: 'changed-name' })).status).toBe(404);
    expect((await outsider.delete(`/api/pipelines/${body.data._id}`)).status).toBe(404);
  });
});
