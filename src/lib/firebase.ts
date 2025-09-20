
// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDX-Pxso7VPzTY81lZklpGIk1No2of4sn4",
  authDomain: "futebol-manager-su7td.firebaseapp.com",
  projectId: "futebol-manager-su7td",
  storageBucket: "futebol-manager-su7td.firebasestorage.app",
  messagingSenderId: "647939066109",
  appId: "1:647939066109:web:3d6bc028b0a4a6fab9d694"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };

    