const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Pipeline = require('../src/models/Pipeline');
const Build = require('../src/models/Build');
const db = require('./db');
const { sign } = require('./helpers');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const payload = { status: 'failed', branch: 'main', commit: 'a1b2c3d', durationSeconds: 95 };

async function makePipeline() {
  const { _id } = await Pipeline.create({ name: 'web-frontend' });
  return Pipeline.findById(_id).select('+webhookSecret');
}

function send(pipeline, body, { secret = pipeline.webhookSecret, id = pipeline._id } = {}) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  return request(app)
    .post(`/api/webhooks/${id}`)
    .set('Content-Type', 'application/json')
    .set('x-pipelinewatch-signature', sign(secret, raw))
    .send(raw);
}

describe('build webhook', () => {
  test('stores a build when the signature is valid', async () => {
    const pipeline = await makePipeline();
    const res = await send(pipeline, payload);

    expect(res.status).toBe(201);
    expect(res.body.data.buildNumber).toBe(1);
    expect(await Build.countDocuments()).toBe(1);
  });

  test('numbers builds sequentially per pipeline', async () => {
    const pipeline = await makePipeline();
    const first = await send(pipeline, payload);
    const second = await send(pipeline, { ...payload, status: 'success' });

    expect(first.body.data.buildNumber).toBe(1);
    expect(second.body.data.buildNumber).toBe(2);
  });

  test('never hands out the same build number twice under concurrent requests', async () => {
    const pipeline = await makePipeline();
    const responses = await Promise.all(Array.from({ length: 8 }, () => send(pipeline, payload)));
    const numbers = responses.map((r) => r.body.data.buildNumber).sort((a, b) => a - b);

    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test('rejects a wrong signature and stores nothing', async () => {
    const pipeline = await makePipeline();
    const res = await send(pipeline, payload, { secret: 'wrong-secret' });

    expect(res.status).toBe(401);
    expect(await Build.countDocuments()).toBe(0);
  });

  test('rejects a request with no signature header', async () => {
    const pipeline = await makePipeline();
    const res = await request(app).post(`/api/webhooks/${pipeline._id}`).send(payload);

    expect(res.status).toBe(401);
  });

  test('rejects a body that was changed after signing', async () => {
    const pipeline = await makePipeline();
    const signed = JSON.stringify(payload);
    const res = await request(app)
      .post(`/api/webhooks/${pipeline._id}`)
      .set('Content-Type', 'application/json')
      .set('x-pipelinewatch-signature', sign(pipeline.webhookSecret, signed))
      .send(JSON.stringify({ ...payload, status: 'success' }));

    expect(res.status).toBe(401);
  });

  test('returns 404 for an unknown pipeline', async () => {
    const pipeline = await makePipeline();
    const res = await send(pipeline, payload, { id: new mongoose.Types.ObjectId() });

    expect(res.status).toBe(404);
  });

  test('returns 400 for an invalid payload', async () => {
    const pipeline = await makePipeline();
    const res = await send(pipeline, { ...payload, status: 'exploded' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('status');
  });

  test('returns 400 for malformed JSON', async () => {
    const pipeline = await makePipeline();
    const res = await send(pipeline, '{"status": ');

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/JSON/);
  });
});
