const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, Timestamp } = require('firebase/firestore');
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } = require('firebase/auth');
require('dotenv').config({ path: './temp_admin.env' });

const firebaseConfig = {
    projectId: process.env.APP_FIREBASE_PROJECT_ID,
    appId: process.env.APP_FIREBASE_APP_ID,
    storageBucket: `${process.env.APP_FIREBASE_PROJECT_ID}.firebasestorage.app`,
    apiKey: process.env.APP_FIREBASE_API_KEY,
    authDomain: `${process.env.APP_FIREBASE_PROJECT_ID}.firebaseapp.com`,
    messagingSenderId: process.env.APP_FIREBASE_MESSAGING_SENDER_ID
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function createAdminUser() {
    try {
        // First sign in as import user
        const importEmail = process.env.IMPORT_USER_EMAIL;
        const importPassword = process.env.IMPORT_USER_PASSWORD;
        
        if (!importEmail || !importPassword) {
            console.error('Import user credentials not found in environment variables');
            process.exit(1);
        }

        // Sign in as import user to get proper permissions
        await signInWithEmailAndPassword(auth, importEmail, importPassword);
        console.log('Signed in as import user');

        // Get the admin user credentials to create
        const adminEmail = process.env.ADMIN_USER_EMAIL;
        const adminPassword = process.env.ADMIN_USER_PASSWORD;

        if (!adminEmail || !adminPassword) {
            console.error('Admin credentials not found in environment variables');
            process.exit(1);
        }
        
        // Create the admin user in Firebase Auth
        // We need to sign out first to create the new user
        await signOut(auth);
        const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
        const adminUid = userCredential.user.uid;
        console.log('Created admin user in Firebase Auth');

        // Sign back in as import user to create the Firestore document
        await signInWithEmailAndPassword(auth, importEmail, importPassword);
        
        // Create the admin document in Firestore
        const userDocRef = doc(db, 'users', adminUid);
        await setDoc(userDocRef, {
            email: adminEmail,
            isAdmin: true,
            createdAt: Timestamp.now()
        });
        console.log('Created admin user document in Firestore');
        process.exit(0);
    } catch (error) {
        console.error('Error creating admin user:', error);
        process.exit(1);
    }
}

createAdminUser();
