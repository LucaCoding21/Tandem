// Firebase configuration for Tandem app (Expo)
// iOS only - using Firebase Anonymous Auth

import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyBhZMp4LlIRqDpyP_aOQwPNIPGChB89bes",
  authDomain: "tandem-bbb7c.firebaseapp.com",
  projectId: "tandem-bbb7c",
  storageBucket: "tandem-bbb7c.firebasestorage.app",
  messagingSenderId: "1070795433727",
  appId: "1:1070795433727:web:b977f3eb57eb383e844eca"
};

// Initialize Firebase (with duplicate check)
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize Firebase Authentication with AsyncStorage persistence
let authInstance;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (e) {
  // Reuse existing instance during fast refresh/hot reload
  authInstance = getAuth(app);
}
export const auth = authInstance;

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Firebase Storage and get a reference to the service
export const storage = getStorage(app);

export default app;
