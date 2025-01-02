const admin = require('firebase-admin');
const dotenv = require('dotenv');
const path = require('path');
const functions = require('firebase-functions');

// Load environment variables from the correct location
const envPath = path.join(__dirname, '..', '.env');
dotenv.config({ path: envPath });

// For debugging
console.log('Loading environment variables from:', envPath);
console.log('Project ID:', process.env.APP_FIREBASE_PROJECT_ID);

// Initialize Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp();
    console.log('Firebase Admin initialized with project:', admin.app().options.projectId);
}

// Function to verify ID token
const verifyIdToken = async (idToken) => {
    try {
        // Log token details (safely)
        console.log('Token debug info:', {
            length: idToken.length,
            prefix: idToken.substring(0, 10) + '...',
            suffix: '...' + idToken.substring(idToken.length - 10),
            structure: idToken.includes('.') ? 'Contains dots (JWT format)' : 'No dots (might not be JWT)',
            parts: idToken.split('.').length
        });

        const decodedToken = await admin.auth().verifyIdToken(idToken);
        console.log('Token verification successful:', {
            uid: decodedToken.uid,
            provider: decodedToken.firebase?.sign_in_provider,
            email: decodedToken.email,
            emailVerified: decodedToken.email_verified,
            issuer: decodedToken.iss,
            audience: decodedToken.aud
        });
        return decodedToken;
    } catch (error) {
        console.error('Token verification failed:', {
            error: error.message,
            code: error.code,
            errorInfo: error.errorInfo
        });
        throw error;
    }
};

module.exports = {
    admin,
    verifyIdToken
};
