const admin = require('firebase-admin');
require('dotenv').config();

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  databaseURL: `https://${process.env.VITE_PROJECT_ID}.firebaseio.com`,
  projectId: process.env.VITE_PROJECT_ID
});

const db = admin.firestore();

async function setupDatabase() {
  try {
    // Create initial questions
    console.log('Creating questions...');
    const questionsRef = db.collection('questions');
    const q1 = await questionsRef.add({
      text: "What is your product or service?",
      order: 1,
      required: true,
    });
    console.log('Created question 1:', q1.id);

    const q2 = await questionsRef.add({
      text: "Who is your target audience?",
      order: 2,
      required: true,
    });
    console.log('Created question 2:', q2.id);

    const q3 = await questionsRef.add({
      text: "What are the key benefits of your product/service?",
      order: 3,
      required: true,
    });
    console.log('Created question 3:', q3.id);

    // Create initial prompt template
    console.log('Creating prompt template...');
    const promptTemplatesRef = db.collection('promptTemplates');
    const template = await promptTemplatesRef.add({
      template: `Create a compelling sales script based on the following information:
Product/Service: {answer1}
Target Audience: {answer2}
Key Benefits: {answer3}

Please create a natural, conversational sales script that:
1. Opens with a strong hook
2. Addresses the target audience's pain points
3. Presents the benefits clearly
4. Includes a clear call to action
5. Uses persuasive but authentic language`,
      name: "Default Sales Script Template",
      isDefault: true,
    });
    console.log('Created template:', template.id);

    console.log('Basic database structure created successfully!');
    
  } catch (error) {
    console.error('Error setting up database:', error);
    console.error('Error details:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
  }
}

// Run the setup
setupDatabase().then(() => {
  console.log('Setup complete!');
  process.exit(0);
}).catch(error => {
  console.error('Setup failed:', error);
  process.exit(1);
});
