import { getApp, getApps, initializeApp } from "firebase/app";
import type { FirebaseOptions } from "firebase/app";

// Firebase config is kept public-safe; values can be overridden via env vars.
// Defaults match the project's provided web configuration so it works out of the box.
const firebaseConfig: FirebaseOptions = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyCf6iGsQ9qkhbuEcKUGmgjipdWu9cwNuyc",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "ataya-b42e1.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "ataya-b42e1",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "ataya-b42e1.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    "502296673521",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:502296673521:web:6158edfb7e67bf750d3d50",
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
