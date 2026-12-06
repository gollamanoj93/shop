import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

// From Firebase console → Settings → General → Your apps. This config is public by design;
// firestore.rules is what protects the data.
const firebaseConfig = {
  apiKey: 'AIzaSyDVJFNgq3sN0bRGxmhyAjrJMbfyRnZ1Bws',
  authDomain: 'shop-a9a31.firebaseapp.com',
  projectId: 'shop-a9a31',
  storageBucket: 'shop-a9a31.firebasestorage.app',
  messagingSenderId: '1026224630783',
  appId: '1:1026224630783:web:dd90d875344b574ada55ca',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Local development (npm start) uses the emulators (npm run emulators), so tests never touch live data.
if (location.hostname === 'localhost') {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
}
