const mongoose = require('mongoose');
const Build = require('../models/Build');
const Pipeline = require('../models/Pipeline');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const { pipeline, status, branch, page, limit } = req.query;

  const ownedPipelines = await Pipeline.find({ owner: req.user._id }).distinct('_id');
  const filter = { pipeline: { $in: ownedPipelines } };
  if (pipeline) {
    filter.pipeline = ownedPipelines.some((id) => String(id) === pipeline)
      ? new mongoose.Types.ObjectId(pipeline)
      : { $in: [] };
  }
  if (status) filter.status = status;
  if (branch) filter.branch = branch;

  const [builds, total] = await Promise.all([
    Build.find(filter)
      .sort({ createdAt: -1, buildNumber: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('pipeline', 'name'),
    Build.countDocuments(filter),
  ]);

  res.json({
    data: builds,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

exports.get = asyncHandler(async (req, res) => {
  const build = await Build.findById(req.params.id).populate('pipeline', 'name repoUrl owner');
  if (!build || !build.pipeline || String(build.pipeline.owner) !== String(req.user._id)) {
    throw new ApiError(404, 'Build not found');
  }
  res.json({ data: build });
});
