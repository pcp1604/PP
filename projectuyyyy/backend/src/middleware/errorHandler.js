const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  console.error(err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = { message, statusCode: 404 };
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = { message, statusCode: 400 };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = { message, statusCode: 400 };
  }

  // Firebase Auth errors
  if (err.code === 'auth/user-not-found') {
    const message = 'User not found';
    error = { message, statusCode: 404 };
  }

  if (err.code === 'auth/invalid-email') {
    const message = 'Invalid email address';
    error = { message, statusCode: 400 };
  }

  if (err.code === 'auth/weak-password') {
    const message = 'Password should be at least 6 characters';
    error = { message, statusCode: 400 };
  }

  if (err.code === 'auth/email-already-in-use') {
    const message = 'Email already in use';
    error = { message, statusCode: 400 };
  }

  if (err.code === 'auth/wrong-password') {
    const message = 'Invalid credentials';
    error = { message, statusCode: 401 };
  }

  if (err.code === 'auth/invalid-credential') {
    const message = 'Invalid credentials';
    error = { message, statusCode: 401 };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = { message, statusCode: 401 };
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = { message, statusCode: 401 };
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

module.exports = { errorHandler, notFound };
