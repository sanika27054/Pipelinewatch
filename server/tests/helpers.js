const crypto = require('crypto');

exports.sign = (secret, rawBody) =>
  `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;
