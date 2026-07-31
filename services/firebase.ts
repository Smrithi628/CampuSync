import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  Auth,
  getAuth,
  initializeAuth,
} from "firebase/auth";

// @ts-expect-error Firebase exposes this at runtime for React Native,
// but its declaration is not being selected by this Expo TypeScript setup.
import { getReactNativePersistence } from "firebase/auth";

import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";
const firebaseConfig = {
  apiKey: "AIzaSyDAvLpOAbi9vEE9l-XiaKnz2esARm2CEv4",
  authDomain: "campusync-556e8.firebaseapp.com",
  projectId: "campusync-556e8",
  storageBucket: "campusync-556e8.firebasestorage.app",
  messagingSenderId: "793811788119",
  appId: "1:793811788119:web:12670bbd33b659ea221e12",
};

const firebaseApp =
  getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig);

let auth: Auth;

if (Platform.OS === "web") {
  auth = getAuth(firebaseApp);
} else {
  try {
    auth = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    /*
     * Firebase Auth may already be initialized during
     * Expo Fast Refresh.
     */
    auth = getAuth(firebaseApp);
  }
}

const db = getFirestore(firebaseApp);

export {
  auth,
  db,
  firebaseApp,
};