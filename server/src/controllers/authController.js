const User = require('../models/User');
const Pipeline = require('../models/Pipeline');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { hashPassword, verifyPassword } = require('../utils/password');
const { createSessionToken, sessionDurationSeconds } = require('../utils/sessionToken');

const cookieOptions = [
  'Path=/',
  'HttpOnly',
  'SameSite=Lax',
  `Max-Age=${sessionDurationSeconds}`,
];

function setSessionCookie(res, userId) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `pipelinewatch_session=${createSessionToken(userId)}; ${cookieOptions.join('; ')}${secure}`
  );
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

exports.register = asyncHandler(async (req, res) => {
  const firstUser = (await User.countDocuments()) === 0;
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    passwordHash: await hashPassword(req.body.password),
  });

  if (firstUser) {
    await Pipeline.updateMany(
      { $or: [{ owner: { $exists: false } }, { owner: null }] },
      { $set: { owner: user._id } }
    );
  }

  setSessionCookie(res, user._id);
  res.status(201).json({ data: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  const valid = user && (await verifyPassword(req.body.password, user.passwordHash));
  if (!valid) throw new ApiError(401, 'Email or password is incorrect');

  setSessionCookie(res, user._id);
  res.json({ data: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ data: publicUser(req.user) });
});

exports.logout = asyncHandler(async (req, res) => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `pipelinewatch_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
  res.status(204).end();
});
