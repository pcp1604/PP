const admin = require('firebase-admin');
const { initializeApp } = require('firebase/app');
const { getAuth } = require('firebase/auth');
const { getFirestore } = require('firebase/firestore');

let adminApp = null;
let clientApp = null;

const initializeFirebase = () => {
  try {
    // Initialize Firebase Admin SDK
    if (!admin.apps.length) {
      const serviceAccount = {
        type: 'service_account',
        project_id: process.env.FIREBASE_PROJECT_ID,
        private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
        private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        client_email: process.env.FIREBASE_CLIENT_EMAIL,
        client_id: process.env.FIREBASE_CLIENT_ID,
        auth_uri: process.env.FIREBASE_AUTH_URI,
        token_uri: process.env.FIREBASE_TOKEN_URI,
        auth_provider_x509_cert_url: process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL,
        client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL
      };

      adminApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: process.env.FIREBASE_PROJECT_ID
      });
    }

    // Initialize Firebase Client SDK
    const clientConfig = {
      apiKey: process.env.FIREBASE_API_KEY,
      authDomain: `${process.env.FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: process.env.FIREBASE_PROJECT_ID,
      storageBucket: `${process.env.FIREBASE_PROJECT_ID}.appspot.com`,
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.FIREBASE_APP_ID
    };

    clientApp = initializeApp(clientConfig);

    console.log('✅ Firebase initialized successfully');
  } catch (error) {
    console.error('❌ Firebase initialization failed:', error.message);
    throw error;
  }
};

const getAdminAuth = () => {
  if (!adminApp) {
    throw new Error('Firebase Admin not initialized');
  }
  return admin.auth();
};

const getAdminFirestore = () => {
  if (!adminApp) {
    throw new Error('Firebase Admin not initialized');
  }
  return admin.firestore();
};

const getClientAuth = () => {
  if (!clientApp) {
    throw new Error('Firebase Client not initialized');
  }
  return getAuth(clientApp);
};

const getClientFirestore = () => {
  if (!clientApp) {
    throw new Error('Firebase Client not initialized');
  }
  return getFirestore(clientApp);
};

module.exports = {
  initializeFirebase,
  getAdminAuth,
  getAdminFirestore,
  getClientAuth,
  getClientFirestore
};
