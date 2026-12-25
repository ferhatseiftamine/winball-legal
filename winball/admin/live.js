// Google sign-in and the database of the game. What an account may do is decided by the rules of the database, not here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, setPersistence, browserLocalPersistence, browserSessionPersistence, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import { getDatabase, get, onValue, ref, update } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";
import { config } from "./config.js";
import { start } from "./admin.js";

const app = initializeApp(config);
const auth = getAuth(app);
const db = getDatabase(app);

start(document.getElementById("app"), {
  now: () => Date.now(),
  onUser: (told) => onAuthStateChanged(auth, (u) => told(u && { id: u.uid, email: u.email })),
  // As an app on the home screen it stays signed in, until "Sign out". In a browser it ends with the tab, in case the computer is not only yours.
  signIn: async () => { await setPersistence(auth, matchMedia("(display-mode: standalone)").matches || navigator.standalone ? browserLocalPersistence : browserSessionPersistence); await signInWithPopup(auth, new GoogleAuthProvider()); },
  signOut: () => signOut(auth),
  get: async (path) => (await get(ref(db, path))).val(),
  watch: (path, told, failed) => onValue(ref(db, path), (s) => told(s.val()), failed),
  change: (changes) => update(ref(db), changes),
});
