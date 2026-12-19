const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const keyLength = 64;

exports.hashPassword = async (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, keyLength);
  return `${salt}:${hash.toString('hex')}`;
};

exports.verifyPassword = async (password, storedHash) => {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = await scrypt(password, salt, keyLength);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};
