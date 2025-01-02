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
  },
  // Add more function configurations here
};
