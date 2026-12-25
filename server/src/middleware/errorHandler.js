function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file exceeds the 5 MB limit.' });
  }

  // MongoDB duplicate key error
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({ error: `A record with that ${field} already exists.` });
  }

  // Mongoose invalid ObjectId CastError
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier format.' });
  }

  // Mongoose validation error
  if (err && err.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ error: first?.message || 'Validation failed.' });
  }

  if (err && err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err && typeof err.message === 'string' && err.message.startsWith('Only JPG')) {
    return res.status(400).json({ error: err.message });
  }

  console.error('Unhandled server error:', err);
  res.status(500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message || 'Internal server error.',
  });
}

module.exports = { notFoundHandler, errorHandler };
