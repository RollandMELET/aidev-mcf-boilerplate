const {admin, verifyIdToken} = require('./firebase-config');
const {onCall, onRequest, HttpsOptions} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const {errorHandler} = require('./middleware');

// Initialize Firebase Admin with explicit project configuration
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: process.env.APP_FIREBASE_PROJECT_ID,
    credential: admin.credential.applicationDefault()
  });
}

/**
 * Create a base function with consistent error handling and logging
 * @param {Object} config - Function configuration
 * @param {Function} handler - Main function logic
 * @returns {Function} Firebase callable function
 */
const createBaseFunction = (config, handler) => {
  const functionConfig = {
    memory: config.memory || '256MiB',
    timeoutSeconds: config.timeoutSeconds || 60,
    maxInstances: config.maxInstances || 10,
    region: 'us-central1',
    cors: true,
    invoker: 'public',  // Allow public access, we'll handle auth in the function
  };

  return onRequest(functionConfig, async (req, res) => {
    try {
      // Add CORS headers
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Access-Control-Allow-Methods', 'GET, POST');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      
      // Handle preflight requests
      if (req.method === 'OPTIONS') {
        res.status(204).send('');
        return;
      }

      // Extract auth token from Authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.error('Missing or invalid Authorization header');
        res.status(401).json({ 
          error: 'Unauthorized',
          message: 'Missing or invalid Authorization header'
        });
        return;
      }

      const idToken = authHeader.split('Bearer ')[1];
      
      // Debug logging
      logger.info('Attempting to verify token', {
        projectId: process.env.APP_FIREBASE_PROJECT_ID,
        tokenLength: idToken.length,
        tokenPreview: idToken.substring(0, 10) + '...'
      });
      
      try {
        // Use the new verifyIdToken function
        const decodedToken = await verifyIdToken(idToken);
        logger.info('Successfully verified auth token', { 
          uid: decodedToken.uid,
          projectId: decodedToken.firebase?.sign_in_provider
        });
        
        req.auth = { uid: decodedToken.uid };
        
        const result = await handler({
          data: req.body,
          auth: req.auth
        });

        res.json(result);
      } catch (error) {
        logger.error('Token verification failed', { 
          error: error.message
        });
        res.status(401).json({ 
          error: 'Unauthorized',
          message: 'Invalid authentication token'
        });
      }
    } catch (error) {
      logger.error(`Function error: ${handler.name}`, {
        message: error.message,
        stack: error.stack
      });

      const errorResponse = errorHandler(error, {
        functionName: handler.name,
        inputData: req.body
      });

      res.status(error.code === 'UNAUTHENTICATED' ? 401 : 500).json(errorResponse);
    }
  });
};

module.exports = createBaseFunction;
