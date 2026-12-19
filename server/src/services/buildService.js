const crypto = require('crypto');
const Pipeline = require('../models/Pipeline');
const Build = require('../models/Build');
const ApiError = require('../utils/ApiError');

async function recordBuild(pipelineId, payload) {
  const pipeline = await Pipeline.findByIdAndUpdate(
    pipelineId,
    { $inc: { buildCounter: 1 } },
    { new: true }
  ).select('+buildCounter');

  if (!pipeline) throw new ApiError(404, 'Pipeline not found');

  return Build.create({ ...payload, pipeline: pipeline._id, buildNumber: pipeline.buildCounter });
}

const branches = ['main', 'main', 'main', 'develop', 'feature/login', 'fix/cache-ttl'];

function simulateBuild(pipelineId) {
  const failed = Math.random() < 0.3;
  return recordBuild(pipelineId, {
    status: failed ? 'failed' : 'success',
    branch: branches[Math.floor(Math.random() * branches.length)],
    commit: crypto.randomBytes(4).toString('hex').slice(0, 7),
    durationSeconds: Math.round(40 + Math.random() * 200),
    startedAt: new Date(),
  });
}

module.exports = { recordBuild, simulateBuild };
