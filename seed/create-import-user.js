const admin = require('firebase-admin');

// Initialize Firebase Admin with application default credentials
admin.initializeApp();

async function createImportUser(email, password) {
    try {
        // Create the user
        const userRecord = await admin.auth().createUser({
            email: email,
            password: password,
            emailVerified: true,
        });

        // Set custom claims
        await admin.auth().setCustomUserClaims(userRecord.uid, { admin: true });

        console.log('Successfully created import user:', userRecord.uid);
        return userRecord.uid;
    } catch (error) {
        console.error('Error creating import user:', error);
        process.exit(1);
    }
}

// Get email and password from environment variables
const email = process.env.IMPORT_USER_EMAIL;
const password = process.env.IMPORT_USER_PASSWORD;

createImportUser(email, password);
