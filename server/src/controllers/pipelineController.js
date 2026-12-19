const Pipeline = require('../models/Pipeline');
const Build = require('../models/Build');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { getPipelineStats, getSummaries, emptySummary } = require('../services/statsService');
const { simulateBuild } = require('../services/buildService');

async function findOrFail(id, owner) {
  const pipeline = await Pipeline.findOne({ _id: id, owner });
  if (!pipeline) throw new ApiError(404, 'Pipeline not found');
  return pipeline;
}

exports.list = asyncHandler(async (req, res) => {
  const pipelines = await Pipeline.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  const summaries = await getSummaries(pipelines.map((p) => p._id));

  const data = pipelines.map((p) => ({
    ...p,
    summary: summaries.get(String(p._id)) || emptySummary,
  }));
  res.json({ data });
});

exports.create = asyncHandler(async (req, res) => {
  const created = await Pipeline.create({ ...req.body, owner: req.user._id });
  const pipeline = await Pipeline.findById(created._id);
  res.status(201).json({ data: pipeline });
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ data: await findOrFail(req.params.id, req.user._id) });
});

exports.update = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    {
      new: true,
      runValidators: true,
    }
  );
  if (!pipeline) throw new ApiError(404, 'Pipeline not found');
  res.json({ data: pipeline });
});

exports.remove = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!pipeline) throw new ApiError(404, 'Pipeline not found');
  await Build.deleteMany({ pipeline: pipeline._id });
  res.status(204).end();
});

exports.stats = asyncHandler(async (req, res) => {
  await findOrFail(req.params.id, req.user._id);
  res.json({ data: await getPipelineStats(req.params.id) });
});

exports.webhookInfo = asyncHandler(async (req, res) => {
  const pipeline = await findOrFail(req.params.id, req.user._id);

  res.json({
    data: {
      url: `${env.publicUrl}/api/webhooks/${pipeline._id}`,
      signatureHeader: 'x-pipelinewatch-signature',
    },
  });
});

exports.rotateWebhookSecret = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findOne({ _id: req.params.id, owner: req.user._id }).select(
    '+webhookSecret'
  );
  if (!pipeline) throw new ApiError(404, 'Pipeline not found');

  const secret = crypto.randomBytes(32).toString('hex');
  pipeline.webhookSecret = secret;
  await pipeline.save();
  res.json({ data: { secret } });
});

exports.simulate = asyncHandler(async (req, res) => {
  await findOrFail(req.params.id, req.user._id);
  const build = await simulateBuild(req.params.id);
  res.status(201).json({ data: build });
});
