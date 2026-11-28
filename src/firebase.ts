import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAknNKOns1LAWcPuZ1jy6EF_TxnaRFy8as',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'carisma-house.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'carisma-house',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'carisma-house.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '351050908324',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:351050908324:web:9daecd2aecb814c7b1dc31',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-2R29MP50XD',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
