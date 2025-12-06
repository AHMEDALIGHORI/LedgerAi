import { initializeApp as initApp } from "firebase/app";
import { 
  getAuth as getFirebaseAuth, 
  signInAnonymously as firebaseSignInAnonymously, 
  onAuthStateChanged as firebaseOnAuthStateChanged, 
  signInWithCustomToken as firebaseSignInWithCustomToken 
} from "firebase/auth";
import { 
  getFirestore as getFirebaseFirestore, 
  collection as firebaseCollection, 
  addDoc as firebaseAddDoc, 
  updateDoc as firebaseUpdateDoc, 
  deleteDoc as firebaseDeleteDoc, 
  doc as firebaseDoc, 
  onSnapshot as firebaseOnSnapshot, 
  query as firebaseQuery, 
  serverTimestamp as firebaseServerTimestamp 
} from "firebase/firestore";

const firebaseConfig = JSON.parse(typeof window.__firebase_config !== 'undefined' ? window.__firebase_config : '{}');

let app, auth, db;
let useMock = false;

try {
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes("DUMMY")) {
    throw new Error("Dummy API Key detected");
  }
  app = initApp(firebaseConfig);
  auth = getFirebaseAuth(app);
  db = getFirebaseFirestore(app);
} catch (e) {
  console.warn("Firebase initialization failed. Using Mock Mode.", e);
  useMock = true;
}

// Exports
export const initializeApp = () => app;
export const getAuth = () => auth;
export const getFirestore = () => db;

// Auth Wrappers
export const signInAnonymously = async (authInstance) => {
  if (useMock) {
    console.log("Mock: signInAnonymously");
    return { user: { uid: 'mock-user-123', isAnonymous: true } };
  }
  return firebaseSignInAnonymously(authInstance);
};

export const onAuthStateChanged = (authInstance, callback) => {
  if (useMock) {
    console.log("Mock: onAuthStateChanged");
    callback({ uid: 'mock-user-123', isAnonymous: true });
    return () => {};
  }
  return firebaseOnAuthStateChanged(authInstance, callback);
};

export const signInWithCustomToken = async (authInstance, token) => {
  if (useMock) {
    console.log("Mock: signInWithCustomToken");
    return { user: { uid: 'mock-user-123' } };
  }
  return firebaseSignInWithCustomToken(authInstance, token);
};

// Firestore Wrappers
export const collection = (dbInstance, ...pathSegments) => {
  if (useMock) return { type: 'collection', path: pathSegments.join('/') };
  return firebaseCollection(dbInstance, ...pathSegments);
};

export const addDoc = async (coll, data) => {
  if (useMock) {
    console.log("Mock: addDoc", coll, data);
    return { id: 'mock-doc-' + Date.now() };
  }
  return firebaseAddDoc(coll, data);
};

export const updateDoc = async (docRef, data) => {
  if (useMock) {
    console.log("Mock: updateDoc", docRef, data);
    return;
  }
  return firebaseUpdateDoc(docRef, data);
};

export const deleteDoc = async (docRef) => {
  if (useMock) {
    console.log("Mock: deleteDoc", docRef);
    return;
  }
  return firebaseDeleteDoc(docRef);
};

export const doc = (dbInstance, ...pathSegments) => {
  if (useMock) return { type: 'doc', path: pathSegments.join('/') };
  return firebaseDoc(dbInstance, ...pathSegments);
};

export const onSnapshot = (queryObj, onNext, onError) => {
  if (useMock) {
    console.log("Mock: onSnapshot", queryObj);
    // Return some dummy data after a delay
    setTimeout(() => {
        onNext({
            docs: [
                { id: '1', data: () => ({ date: new Date().toISOString(), description: "Mock Transaction 1", amount: 100, type: 'income', category: 'Sales', status: 'verified' }) },
                { id: '2', data: () => ({ date: new Date().toISOString(), description: "Mock Transaction 2", amount: 50, type: 'expense', category: 'Meals', status: 'pending' }) }
            ]
        });
    }, 500);
    return () => {};
  }
  return firebaseOnSnapshot(queryObj, onNext, onError);
};

export const query = (coll, ...constraints) => {
  if (useMock) return { ...coll, constraints };
  return firebaseQuery(coll, ...constraints);
};

export const serverTimestamp = () => {
  if (useMock) return new Date().toISOString();
  return firebaseServerTimestamp();
};
