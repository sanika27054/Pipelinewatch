const asyncHandler = require('../utils/asyncHandler');
const { recordBuild } = require('../services/buildService');

exports.receive = asyncHandler(async (req, res) => {
  const build = await recordBuild(req.pipeline._id, req.body);
  res.status(201).json({
    data: { id: build._id, buildNumber: build.buildNumber, status: build.status },
  });
});
