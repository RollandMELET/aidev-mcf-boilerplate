const logger = require("firebase-functions/logger");

// Error handling middleware
const errorHandler = (error, context = {}) => {
  // Log detailed error information
  logger.error('Function Error', {
    message: error.message,
    stack: error.stack,
    context: context
  });

  // Standardize error response
  return {
    success: false,
    error: {
      message: error.message,
      code: error.code || 'INTERNAL_ERROR',
      details: context
    }
  };
};

// Authentication middleware
const requireAuth = (request) => {
  if (!request.auth) {
    throw new Error('Authentication required: User must be logged in');
  }
  return request.auth.uid;
};

// Input validation middleware
const validateInput = (data, requiredFields) => {
  for (const field of requiredFields) {
    if (!data[field]) {
      throw new Error(`Missing required field: ${field}`);
    }
  }
};

module.exports = {
  errorHandler,
  requireAuth,
  validateInput
};
