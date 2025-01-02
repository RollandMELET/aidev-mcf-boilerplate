const { initializeApp } = require('firebase/app');
const { getFirestore, collection, doc, setDoc, Timestamp } = require('firebase/firestore');
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateUser } = require('firebase/auth');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Get Firebase config from environment
const firebaseConfig = {
    projectId: process.env.APP_FIREBASE_PROJECT_ID,
    appId: process.env.APP_FIREBASE_APP_ID,
    storageBucket: `${process.env.APP_FIREBASE_PROJECT_ID}.firebasestorage.app`,
    apiKey: process.env.APP_FIREBASE_API_KEY,
    authDomain: `${process.env.APP_FIREBASE_PROJECT_ID}.firebaseapp.com`,
    messagingSenderId: process.env.APP_FIREBASE_MESSAGING_SENDER_ID
};

console.log('Firebase config:', firebaseConfig);

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Process special types like timestamps
function processData(data) {
    const processed = {};
    
    for (const [key, value] of Object.entries(data)) {
        if (value && typeof value === 'object') {
            if (value.__type__ === 'timestamp') {
                processed[key] = Timestamp.fromDate(new Date(value.value));
            } else if (value.__collections__) {
                processed[key] = processData(value);
            } else {
                processed[key] = value;
            }
        } else {
            processed[key] = value;
        }
    }
    
    return processed;
}

function generateSecurePassword() {
    // Generate a 32-character random string with mixed case, numbers, and symbols
    const length = 32;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    let password = '';
    
    // Ensure at least one of each type
    password += charset.match(/[a-z]/)[0]; // lowercase
    password += charset.match(/[A-Z]/)[0]; // uppercase
    password += charset.match(/[0-9]/)[0]; // number
    password += charset.match(/[^a-zA-Z0-9]/)[0]; // symbol
    
    // Fill the rest randomly
    while (password.length < length) {
        const randomBytes = crypto.randomBytes(1);
        const randomIndex = randomBytes[0] % charset.length;
        password += charset[randomIndex];
    }
    
    // Shuffle the password
    return password.split('').sort(() => 0.5 - Math.random()).join('');
}

async function setupImportUser() {
    const email = process.env.IMPORT_USER_EMAIL;
    let password = process.env.IMPORT_USER_PASSWORD;
    
    if (!email) {
        throw new Error('Import user email not found in .env file');
    }
    
    // Generate a secure password if none provided or if it's the default
    if (!password || password === 'import123!') {
        password = generateSecurePassword();
        // Save the new password to .env
        const envPath = path.join(__dirname, '../.env');
        let envContent = fs.readFileSync(envPath, 'utf8');
        envContent = envContent.replace(/IMPORT_USER_PASSWORD=.*/, `IMPORT_USER_PASSWORD=${password}`);
        fs.writeFileSync(envPath, envContent);
        console.log('');
        console.log(' Generated and saved new secure password');
    }
    
    try {
        // Try to create the user first
        await createUserWithEmailAndPassword(auth, email, password);
        console.log(' Created import user');
        
        // Set up the user document with admin privileges
        const userDocRef = doc(db, 'users', auth.currentUser.uid);
        await setDoc(userDocRef, {
            email: email,
            isAdmin: true,
            createdAt: Timestamp.now()
        });
        console.log(' Created admin user document');
    } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
            // If user exists, try to sign in
            await signInWithEmailAndPassword(auth, email, password);
            console.log(' Signed in as import user');
            
            // Ensure the user document exists and has admin privileges
            const userDocRef = doc(db, 'users', auth.currentUser.uid);
            await setDoc(userDocRef, {
                email: email,
                isAdmin: true,
                createdAt: Timestamp.now()
            }, { merge: true });
            console.log(' Updated admin user document');
        } else {
            throw error;
        }
    }
}

const importData = async () => {
    try {
        // Setup import user
        await setupImportUser();

        console.log(' Starting data import...');
        const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'firestore-data.json'), 'utf8'));
        
        for (const [collectionName, documents] of Object.entries(data.__collections__)) {
            console.log(` Processing collection: ${collectionName}`);
            for (const [docId, docData] of Object.entries(documents)) {
                const processedData = processData(docData);
                await setDoc(doc(db, collectionName, docId), processedData);
                console.log(` Created document: ${collectionName}/${docId}`);
            }
        }
        
        console.log(' Data import completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error(' Error importing data:', error);
        process.exit(1);
    }
};

importData();
