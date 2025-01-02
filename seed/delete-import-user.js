const admin = require('firebase-admin');

// Initialize Firebase Admin with application default credentials
admin.initializeApp();

async function deleteImportUser(email) {
    try {
        // Get user by email
        const userRecord = await admin.auth().getUserByEmail(email);
        
        // Delete the user
        await admin.auth().deleteUser(userRecord.uid);
        
        console.log('Successfully deleted import user:', userRecord.uid);
    } catch (error) {
        console.error('Error deleting import user:', error);
        process.exit(1);
    }
}

// Get email from environment variable
const email = process.env.IMPORT_USER_EMAIL;

deleteImportUser(email);
