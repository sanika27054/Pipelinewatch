const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { readSessionToken } = require('../utils/sessionToken');

const requireAuth = asyncHandler(async (req, res, next) => {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('pipelinewatch_session='));
  const token = cookie && cookie.slice('pipelinewatch_session='.length);
  const userId = readSessionToken(token);
  if (!userId) throw new ApiError(401, 'Please sign in to continue');

  const user = await User.findById(userId);
  if (!user) throw new ApiError(401, 'Please sign in to continue');
  req.user = user;
  next();
});

module.exports = requireAuth;
