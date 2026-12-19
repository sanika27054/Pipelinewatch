const crypto = require('crypto');
const env = require('../config/env');

const sessionDurationSeconds = 7 * 24 * 60 * 60;

function sign(payload) {
  return crypto.createHmac('sha256', env.sessionSecret).update(payload).digest('base64url');
}

exports.sessionDurationSeconds = sessionDurationSeconds;

exports.createSessionToken = (userId) => {
  const payload = Buffer.from(
    JSON.stringify({ sub: String(userId), exp: Math.floor(Date.now() / 1000) + sessionDurationSeconds })
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
};

exports.readSessionToken = (token) => {
  if (!token) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;

  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.sub !== 'string' || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return data.sub;
  } catch {
    return null;
  }
};
