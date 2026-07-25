// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      error: { message: 'Validation failed', details },
    });
  }

  // Mongoose duplicate key (e.g. email already exists)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      error: { message: `${field} already in use` },
    });
  }

  // Malformed ObjectId in a route param
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: { message: `Invalid ${err.path}: ${err.value}` },
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.isApiError ? err.message : 'Internal server error';

  if (statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  return res.status(statusCode).json({
    success: false,
    error: { message, ...(err.details ? { details: err.details } : {}) },
  });
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.originalUrl}` },
  });
}

module.exports = { errorHandler, notFoundHandler };
