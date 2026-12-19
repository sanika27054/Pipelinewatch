const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const validateId = (param) => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) {
    return next(new ApiError(404, 'Resource not found'));
  }
  next();
};

module.exports = validateId;
