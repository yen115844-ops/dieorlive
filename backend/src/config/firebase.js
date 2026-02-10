const admin = require('firebase-admin');
require('dotenv').config();

// Initialize Firebase Admin SDK
// You need to download the service account key from Firebase Console
// and save it as 'serviceAccountKey.json' in the config folder
// Or set FIREBASE_SERVICE_ACCOUNT environment variable

let serviceAccount;

try {
  serviceAccount = require('./serviceAccountKey.json');
} catch (error) {
  console.warn('Firebase service account key not found. Push notifications will not work.');
  serviceAccount = null;
}

if (serviceAccount) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID,
  });
  console.log('Firebase Admin SDK initialized');
} else {
  console.warn('Firebase Admin SDK not initialized - missing service account');
}

module.exports = admin;
