import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  query,
  where,
  orderBy,
  Firestore
} from "firebase/firestore";

// Graceful fallback for local development or before configuration completes
let app;
let auth: any = null;
let db: Firestore | null = null;
let isFirebaseEnabled = false;

// We will try to fetch firebase config from a local JSON or environment.
// In AI Studio, the platform provides configurations or we can load them.
const firebaseConfig = {
  apiKey: (window as any).__FIREBASE_API_KEY__ || (import.meta as any).env.VITE_FIREBASE_API_KEY,
  authDomain: (window as any).__FIREBASE_AUTH_DOMAIN__ || (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: (window as any).__FIREBASE_PROJECT_ID__ || (import.meta as any).env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: (window as any).__FIREBASE_STORAGE_BUCKET__ || (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: (window as any).__FIREBASE_MESSAGING_SENDER_ID__ || (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: (window as any).__FIREBASE_APP_ID__ || (import.meta as any).env.VITE_FIREBASE_APP_ID
};

const hasConfig = firebaseConfig.apiKey && firebaseConfig.projectId;

if (hasConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    isFirebaseEnabled = true;
    console.log("Firebase initialized successfully with config!");
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
} else {
  console.log("Firebase config not found. Running in offline/localStorage mode.");
}

// Custom google sign-in handler
export async function signInWithGoogle(): Promise<User | null> {
  if (!isFirebaseEnabled || !auth) {
    console.warn("Firebase is not configured. Simulating Google Auth.");
    // Simulate user login with mock session
    const mockUser = {
      uid: "mock_user_123",
      displayName: "Director Aurora",
      email: "aurora@cinemastudio.ai",
      photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"
    };
    localStorage.setItem("mock_user_session", JSON.stringify(mockUser));
    return mockUser as any;
  }

  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error("Google login failed:", error);
    throw error;
  }
}

// Log out handler
export async function logoutUser(): Promise<void> {
  if (!isFirebaseEnabled || !auth) {
    localStorage.removeItem("mock_user_session");
    return;
  }
  await signOut(auth);
}

// Check auth state changes
export function subscribeToAuth(callback: (user: any | null) => void) {
  if (!isFirebaseEnabled || !auth) {
    // Check localStorage for simulated session
    const stored = localStorage.getItem("mock_user_session");
    if (stored) {
      try {
        callback(JSON.parse(stored));
      } catch {
        callback(null);
      }
    } else {
      callback(null);
    }
    // Listen to changes in simulated storage via event
    const handleStorageChange = () => {
      const updated = localStorage.getItem("mock_user_session");
      callback(updated ? JSON.parse(updated) : null);
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }

  return onAuthStateChanged(auth, callback);
}

// Save Project to Firestore
export async function saveProjectToCloud(userId: string, project: any): Promise<void> {
  if (!isFirebaseEnabled || !db) {
    console.log("Firebase not active. Project stored locally.");
    return;
  }

  try {
    const projectRef = doc(db, "users", userId, "projects", project.id);
    await setDoc(projectRef, {
      ...project,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    console.log("Project saved to cloud successfully!");
  } catch (err) {
    console.error("Error saving project to firestore:", err);
    throw err;
  }
}

// Load Projects from Firestore
export async function loadProjectsFromCloud(userId: string): Promise<any[]> {
  if (!isFirebaseEnabled || !db) {
    return [];
  }

  try {
    const projectsCol = collection(db, "users", userId, "projects");
    const snapshot = await getDocs(projectsCol);
    const projectsList: any[] = [];
    snapshot.forEach((docSnapshot) => {
      projectsList.push(docSnapshot.data());
    });
    // Sort by updated time or created time descending
    return projectsList.sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return dateB - dateA;
    });
  } catch (err) {
    console.error("Error loading projects from cloud:", err);
    return [];
  }
}

export { isFirebaseEnabled, auth, db };
