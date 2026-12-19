const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = err.keyPattern && err.keyPattern.name
      ? 'A pipeline with that name already exists'
      : 'That record already exists';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server';
    details = undefined;
  }

  res.status(status).json({ success: false, message, ...(details && { errors: details }) });
}

module.exports = { notFound, errorHandler };
