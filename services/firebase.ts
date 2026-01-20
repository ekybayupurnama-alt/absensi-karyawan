
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyARjYet75qp83shXLvPHY_eWZC360m4JwE",
  authDomain: "aplikasi-absensi-karyawa-4f47c.firebaseapp.com",
  projectId: "aplikasi-absensi-karyawa-4f47c",
  storageBucket: "aplikasi-absensi-karyawa-4f47c.firebasestorage.app",
  messagingSenderId: "791885871668",
  appId: "1:791885871668:web:076e1eb98177b243192861",
  measurementId: "G-44GC5WK5XL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
