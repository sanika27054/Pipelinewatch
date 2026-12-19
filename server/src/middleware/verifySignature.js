const crypto = require('crypto');
const Pipeline = require('../models/Pipeline');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const verifySignature = asyncHandler(async (req, res, next) => {
  const pipeline = await Pipeline.findById(req.params.pipelineId).select('+webhookSecret');
  if (!pipeline) throw new ApiError(404, 'Pipeline not found');

  const received = Buffer.from(req.get('x-pipelinewatch-signature') || '');
  const digest = crypto
    .createHmac('sha256', pipeline.webhookSecret)
    .update(req.rawBody || '')
    .digest('hex');
  const expected = Buffer.from(`sha256=${digest}`);

  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    throw new ApiError(401, 'Invalid webhook signature');
  }

  req.pipeline = pipeline;
  next();
});

module.exports = verifySignature;
