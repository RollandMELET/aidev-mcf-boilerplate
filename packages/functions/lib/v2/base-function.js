const {onCall} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const {errorHandler} = require('./middleware');

/**
 * Create a base function with consistent error handling and logging
 * @param {Object} config - Function configuration
 * @param {Function} handler - Main function logic
 * @returns {Function} Firebase callable function
 */
const createBaseFunction = (config, handler) => {
  return onCall({
    memory: config.memory || '256MiB',
    timeoutSeconds: config.timeoutSeconds || 60,
    maxInstances: config.maxInstances || 10,
    cors: config.cors || true,
  }, async (request) => {
    try {
      logger.info(`Function started: ${handler.name}`, {
        data: request.data,
        user: request.auth?.uid
      });

      const result = await handler(request);

      logger.info(`Function completed: ${handler.name}`, {
        success: true,
        resultType: typeof result
      });

      return result;
    } catch (error) {
      logger.error(`Function error: ${handler.name}`, {
        message: error.message,
        stack: error.stack
      });

      return errorHandler(error, {
        functionName: handler.name,
        inputData: request.data
      });
    }
  });
};

module.exports = createBaseFunction;
