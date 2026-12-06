import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getAuth, type Auth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

function createFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApps()[0]!
  }

  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.warn(
      '[Carisma House] Firebase config missing. Set VITE_FIREBASE_* in .env to enable orders & admin.'
    )
  }

  return initializeApp(firebaseConfig as Record<string, string>)
}

export const app = createFirebaseApp()
export const db: Firestore = getFirestore(app)
export const auth: Auth = getAuth(app)

export default app
