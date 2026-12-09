export { initializeApp } from 'firebase/app';
export { getAuth, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential,
  sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, signOut, deleteUser } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where,
  getDocs, serverTimestamp, writeBatch } from 'firebase/firestore/lite';
