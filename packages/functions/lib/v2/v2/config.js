// Function configuration settings
module.exports = {
  generateSalesScriptV2: {
    memory: '256MiB',
    timeoutSeconds: 120,
    maxInstances: 10,
    cors: true,
    model: 'o1-mini',
    temperature: 1,
    maxCompletionTokens: 5000,
    region: 'us-central1',
    projectId: process.env.APP_FIREBASE_PROJECT_ID // Add explicit project ID
  },
  // Add more function configurations here
};
