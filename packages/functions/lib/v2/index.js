const admin = require("firebase-admin");
const {OpenAI} = require("openai");
const {defineString} = require('firebase-functions/params');
const logger = require("firebase-functions/logger");

const createBaseFunction = require('./base-function');
const config = require('./config');
const {requireAuth, validateInput} = require('./middleware');

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

// Define environment parameters
const openAiKey = defineString('OPENAI_API_KEY');

// Initialize OpenAI with the API key
let openai;

const generateSalesScriptV2Handler = async (request) => {
  // Validate authentication and input
  const userId = requireAuth(request);
  validateInput(request.data, ['scriptId']);

  const {scriptId} = request.data;

  // Initialize OpenAI if not already initialized
  if (!openai) {
    const apiKey = openAiKey.value();
    if (!apiKey) {
      throw new Error('OpenAI API key is not configured');
    }
    openai = new OpenAI({apiKey});
  }

  // Get the script document and verify ownership
  const scriptDoc = await admin
    .firestore()
    .collection("scripts")
    .doc(scriptId)
    .get();

  if (!scriptDoc.exists) {
    throw new Error('Script not found');
  }

  const scriptData = scriptDoc.data();

  // Verify the script belongs to the authenticated user
  if (scriptData?.userId !== userId) {
    throw new Error('You do not have permission to access this script');
  }

  // Fetch and process answers and questions (same logic as before)
  const answersSnapshot = await admin
    .firestore()
    .collection("answers")
    .where("scriptId", "==", scriptId)
    .where("userId", "==", userId)
    .get();

  const questionsSnapshot = await admin
    .firestore()
    .collection("questions")
    .get();

  const questions = new Map(
    questionsSnapshot.docs.map((doc) => [doc.id, doc.data().text]),
  );

  const qaFormat = answersSnapshot.docs
    .map((doc) => {
      const answer = doc.data();
      const question = questions.get(answer.questionId);
      return `Q: ${question}\nA: ${answer.text}`;
    })
    .join("\n\n");

  // Get the active prompt from the database
  const promptsSnapshot = await admin
    .firestore()
    .collection("prompts")
    .where("isActive", "==", true)
    .limit(1)
    .get();

  if (promptsSnapshot.empty) {
    throw new Error('No active prompt template found');
  }

  const promptTemplate = promptsSnapshot.docs[0].data().content;
  const prompt = promptTemplate.replace('{{qa}}', qaFormat);

  // Generate script using OpenAI
  const completion = await openai.chat.completions.create({
    messages: [{role: "user", content: prompt}],
    model: config.generateSalesScriptV2.model,
    temperature: config.generateSalesScriptV2.temperature,
    max_completion_tokens: config.generateSalesScriptV2.maxCompletionTokens,
  });

  const generatedScript = completion.choices[0].message.content;

  // Update the script document
  await admin
    .firestore()
    .collection("scripts")
    .doc(scriptId)
    .update({
      content: generatedScript,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

  return {
    success: true,
    script: generatedScript,
    metadata: {
      scriptId,
      userId,
      timestamp: new Date().toISOString(),
      modelUsed: config.generateSalesScriptV2.model
    }
  };
};

// Create the Firebase callable function using the base function creator
exports.generateSalesScriptV2 = createBaseFunction(
  config.generateSalesScriptV2, 
  generateSalesScriptV2Handler
);
