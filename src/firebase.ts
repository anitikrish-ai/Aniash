import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  arrayUnion 
} from "firebase/firestore";

import firebaseConfig from "../firebase-applet-config.json";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper for watch history sync in Firestore
export interface WatchHistoryItem {
  animeId: number;
  title: string;
  poster: string;
  episodeNumber: number;
  watchedAt: string | number;
}

/**
 * Synchronizes local storage watch history with Firestore for the logged-in user.
 * Merges both lists based on watchedAt time or unique animeId + episodeNumber.
 */
export async function syncWatchHistory(userId: string) {
  try {
    const userDocRef = doc(db, "users", userId);
    
    // Get remote history
    let remoteHistory: WatchHistoryItem[] = [];
    try {
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        remoteHistory = userDocSnap.data().watchHistory || [];
      }
    } catch (getErr: any) {
      const errMsg = getErr instanceof Error ? getErr.message : String(getErr);
      if (errMsg.toLowerCase().includes("offline") || errMsg.toLowerCase().includes("network") || errMsg.toLowerCase().includes("unreachable")) {
        console.warn("[Firestore] Client is offline, skipping remote sync. Fallback to local storage history.");
        const localHistoryRaw = localStorage.getItem("animelok_history");
        return localHistoryRaw ? JSON.parse(localHistoryRaw) : [];
      }
      handleFirestoreError(getErr, OperationType.GET, `users/${userId}`);
    }

    // Get local history
    const localHistoryRaw = localStorage.getItem("animelok_history");
    const localHistory: WatchHistoryItem[] = localHistoryRaw ? JSON.parse(localHistoryRaw) : [];

    // Merge both, preserving uniqueness of animeId + episodeNumber, prioritizing the newest watchedAt
    const mergedMap = new Map<string, WatchHistoryItem>();

    // Add remote items
    remoteHistory.forEach(item => {
      const key = `${item.animeId}-${item.episodeNumber}`;
      mergedMap.set(key, item);
    });

    // Add local items (overwrite if local is newer or not present)
    localHistory.forEach(item => {
      const key = `${item.animeId}-${item.episodeNumber}`;
      const existing = mergedMap.get(key);
      const itemTime = typeof item.watchedAt === "number" ? item.watchedAt : new Date(item.watchedAt).getTime();
      const existingTime = existing ? (typeof existing.watchedAt === "number" ? existing.watchedAt : new Date(existing.watchedAt).getTime()) : 0;
      
      if (!existing || itemTime > existingTime) {
        mergedMap.set(key, item);
      }
    });

    // Sort descending by watchedAt
    const mergedList = Array.from(mergedMap.values())
      .sort((a, b) => {
        const timeA = typeof a.watchedAt === "number" ? a.watchedAt : new Date(a.watchedAt).getTime();
        const timeB = typeof b.watchedAt === "number" ? b.watchedAt : new Date(b.watchedAt).getTime();
        return timeB - timeA;
      })
      .slice(0, 50); // Keep last 50 items

    // Update both local storage and Firestore
    localStorage.setItem("animelok_history", JSON.stringify(mergedList));
    
    try {
      await setDoc(userDocRef, { watchHistory: mergedList }, { merge: true });
    } catch (writeErr: any) {
      const errMsg = writeErr instanceof Error ? writeErr.message : String(writeErr);
      if (errMsg.toLowerCase().includes("offline") || errMsg.toLowerCase().includes("network") || errMsg.toLowerCase().includes("unreachable")) {
        console.warn("[Firestore] Client is offline, could not write sync to remote. Saved to local storage.");
        return mergedList;
      }
      handleFirestoreError(writeErr, OperationType.WRITE, `users/${userId}`);
    }

    return mergedList;
  } catch (error) {
    console.error("Error syncing watch history:", error);
    return [];
  }
}

/**
 * Adds a single watch history item to both localStorage and Firestore if user is logged in.
 */
export async function saveWatchHistoryItem(userId: string | undefined, item: WatchHistoryItem) {
  try {
    // 1. Update local storage
    const localHistoryRaw = localStorage.getItem("animelok_history");
    let localHistory: WatchHistoryItem[] = localHistoryRaw ? JSON.parse(localHistoryRaw) : [];
    
    // Filter out existing watch of same episode
    localHistory = localHistory.filter(h => !(h.animeId === item.animeId && h.episodeNumber === item.episodeNumber));
    localHistory.unshift(item);
    localHistory = localHistory.slice(0, 50);
    localStorage.setItem("animelok_history", JSON.stringify(localHistory));

    // 2. If logged in, update Firestore
    if (userId) {
      const userDocRef = doc(db, "users", userId);
      try {
        await setDoc(userDocRef, { watchHistory: localHistory }, { merge: true });
      } catch (writeErr: any) {
        const errMsg = writeErr instanceof Error ? writeErr.message : String(writeErr);
        if (errMsg.toLowerCase().includes("offline") || errMsg.toLowerCase().includes("network") || errMsg.toLowerCase().includes("unreachable")) {
          console.warn("[Firestore] Client is offline, could not save item to remote. Saved to local storage.");
        } else {
          handleFirestoreError(writeErr, OperationType.WRITE, `users/${userId}`);
        }
      }
    }
  } catch (error) {
    console.error("Error saving watch history item:", error);
  }
}

/**
 * Saves the entire watch history list to Firestore.
 */
export async function saveWatchHistoryList(userId: string | undefined, list: WatchHistoryItem[]) {
  try {
    if (userId) {
      const userDocRef = doc(db, "users", userId);
      try {
        await setDoc(userDocRef, { watchHistory: list }, { merge: true });
      } catch (writeErr: any) {
        const errMsg = writeErr instanceof Error ? writeErr.message : String(writeErr);
        if (errMsg.toLowerCase().includes("offline") || errMsg.toLowerCase().includes("network") || errMsg.toLowerCase().includes("unreachable")) {
          console.warn("[Firestore] Client is offline, could not save list to remote.");
        } else {
          handleFirestoreError(writeErr, OperationType.WRITE, `users/${userId}`);
        }
      }
    }
  } catch (error) {
    console.error("Error saving watch history list:", error);
  }
}

// Google OAuth for Drive Integrations
let cachedAccessToken: string | null = null;

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("https://www.googleapis.com/auth/drive.file");
googleProvider.setCustomParameters({
  prompt: 'consent'
});

export async function signInWithGoogleAndDrive() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to retrieve Google OAuth access token from popup credential.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error("Google popup authentication failed:", error);
    throw error;
  }
}

export function getGoogleAccessToken() {
  return cachedAccessToken;
}

export function clearGoogleAccessToken() {
  cachedAccessToken = null;
}

// Clear token on logout
auth.onAuthStateChanged((user) => {
  if (!user) {
    clearGoogleAccessToken();
  }
});

