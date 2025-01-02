/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/https");
 * const {onDocumentWritten} = require("firebase-functions/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const functions = require("firebase-functions");
const admin = require("firebase-admin");
const {OpenAI} = require("openai");
const logger = functions.logger;

// Initialize Firebase Admin
admin.initializeApp();

// Initialize OpenAI with the API key
let openai;

// Create and deploy your first functions
// https://firebase.google.com/docs/functions/get-started

// exports.helloWorld = functions.https.onRequest((request, response) => {
//   logger.info("Hello logs!", {structuredData: true});
//   response.send("Hello from Firebase!");
// });

exports.generateSalesScript = functions.https.onCall(async (data, context) => {
  logger.info("Function started with data:", data);

  try {
    // Check if user is authenticated
    if (!context.auth) {
      logger.error("User not authenticated");
      throw new functions.https.HttpsError(
        'unauthenticated',
        'The function must be called while authenticated.'
      );
    }

    const userId = context.auth.uid;
    logger.log("User ID:", userId);

    // Initialize OpenAI if not already initialized
    if (!openai) {
      const apiKey = process.env.OPENAI_API_KEY;
      logger.log("OpenAI API key exists:", !!apiKey);
      if (!apiKey) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          'OpenAI API key is not configured'
        );
      }
      openai = new OpenAI({apiKey});
      logger.log("OpenAI client initialized");
    }

    const {scriptId} = data;
    if (!scriptId) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'The function must be called with a scriptId.'
      );
    }
    logger.log("Script ID:", scriptId);

    // Get the script document and verify ownership
    const scriptDoc = await admin
      .firestore()
      .collection("scripts")
      .doc(scriptId)
      .get();

    logger.log("Script exists:", scriptDoc.exists);
    if (!scriptDoc.exists) {
      throw new functions.https.HttpsError(
        'not-found',
        'Script not found'
      );
    }

    const scriptData = scriptDoc.data();
    logger.log("Script data:", JSON.stringify(scriptData));

    // Verify the script belongs to the authenticated user
    if (scriptData?.userId !== userId) {
      const msg = [
        "Script ownership mismatch.",
        `Script userId: ${scriptData?.userId},`,
        `Request userId: ${userId}`,
      ].join(" ");
      logger.error(msg);
      throw new functions.https.HttpsError(
        'permission-denied',
        'You do not have permission to access this script'
      );
    }

    // Get all answers for this script
    const answersSnapshot = await admin
      .firestore()
      .collection("answers")
      .where("scriptId", "==", scriptId)
      .where("userId", "==", userId)
      .get();

    logger.log("Number of answers found:", answersSnapshot.size);

    // Get questions to map with answers
    const questionsSnapshot = await admin
      .firestore()
      .collection("questions")
      .get();

    logger.log("Number of questions found:", questionsSnapshot.size);

    const questions = new Map(
      questionsSnapshot.docs.map((doc) => [doc.id, doc.data().text]),
    );

    // Format Q&A for the prompt
    const qaFormat = answersSnapshot.docs
      .map((doc) => {
        const answer = doc.data();
        const question = questions.get(answer.questionId);
        return `Q: ${question}\nA: ${answer.text}`;
      })
      .join("\n\n");

    const prompt = `Generate a sales script based on the following questions and answers:\n\n${qaFormat}\n\nGenerate a natural, conversational sales script that incorporates these answers while maintaining a professional tone.`;

    logger.log("Sending prompt to OpenAI");
    const completion = await openai.chat.completions.create({
      messages: [{role: "user", content: prompt}],
      model: "gpt-4",
    });

    const generatedScript = completion.choices[0].message.content;
    logger.log("Generated script length:", generatedScript.length);

    // Update the script document with the generated content
    await admin
      .firestore()
      .collection("scripts")
      .doc(scriptId)
      .update({
        content: generatedScript,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    logger.log("Script updated successfully");
    return {success: true, script: generatedScript};
  } catch (error) {
    logger.error("Error generating sales script:", error);
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    throw new functions.https.HttpsError(
      'internal',
      error.message
    );
  }
});

// Export v2 functions
const v2Functions = require('./src/v2');

// Export all functions
module.exports = {
  ...v2Functions
};
