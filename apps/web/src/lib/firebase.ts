import type { Auth } from "firebase/auth";
import { FIREBASE_AUTH_EMULATOR_URL, FIREBASE_CONFIG, FIREBASE_CONFIGURED } from "./config";
import { DEFAULT_SETTINGS_UNCONFIGURED_NOTE } from "./defaults";

export interface FirebaseIdentity {
  uid: string;
  email: string | null;
}

let authInstance: Auth | null = null;
let authPromise: Promise<Auth | null> | null = null;
let emulatorConnected = false;

async function getAuthInstance(): Promise<Auth | null> {
  if (!FIREBASE_CONFIGURED) return null;
  if (authInstance) return authInstance;
  if (!authPromise) {
    authPromise = (async () => {
      const [{ getApp, getApps, initializeApp }, authModule] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
      ]);
      const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
      const auth = authModule.getAuth(app);
      if (FIREBASE_AUTH_EMULATOR_URL && !emulatorConnected) {
        try {
          authModule.connectAuthEmulator(auth, FIREBASE_AUTH_EMULATOR_URL, { disableWarnings: true });
          emulatorConnected = true;
        } catch {
          // Already connected by an earlier hot reload; the existing connection is reused.
          emulatorConnected = true;
        }
      }
      authInstance = auth;
      return auth;
    })();
  }
  try {
    return await authPromise;
  } catch (error) {
    authPromise = null;
    throw error;
  }
}

function requireConfigured(): void {
  if (!FIREBASE_CONFIGURED) {
    throw new Error(DEFAULT_SETTINGS_UNCONFIGURED_NOTE);
  }
}

export async function subscribeToFirebaseAuth(
  callback: (identity: FirebaseIdentity | null) => void,
): Promise<() => void> {
  const auth = await getAuthInstance();
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  const { onAuthStateChanged } = await import("firebase/auth");
  let cancelled = false;
  const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
    if (cancelled) return;
    callback(
      firebaseUser
        ? { uid: firebaseUser.uid, email: firebaseUser.email ?? null }
        : null,
    );
  });
  return () => {
    cancelled = true;
    unsubscribe();
  };
}

export async function firebaseSignIn(email: string, password: string): Promise<void> {
  requireConfigured();
  const auth = await getAuthInstance();
  if (!auth) throw new Error(DEFAULT_SETTINGS_UNCONFIGURED_NOTE);
  const { signInWithEmailAndPassword } = await import("firebase/auth");
  await signInWithEmailAndPassword(auth, email, password);
}

export async function firebaseSignUp(
  email: string,
  password: string,
  displayName: string,
): Promise<void> {
  requireConfigured();
  const auth = await getAuthInstance();
  if (!auth) throw new Error(DEFAULT_SETTINGS_UNCONFIGURED_NOTE);
  const { createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const trimmed = displayName.trim();
  if (trimmed && credential.user) {
    await updateProfile(credential.user, { displayName: trimmed });
    // Refresh the token so the Worker receives the updated display name claim.
    await credential.user.getIdToken(true).catch(() => undefined);
  }
}

export async function firebaseSignOut(): Promise<void> {
  requireConfigured();
  const auth = await getAuthInstance();
  if (!auth) return;
  const { signOut } = await import("firebase/auth");
  await signOut(auth);
}

export async function firebaseSendPasswordReset(email: string): Promise<void> {
  requireConfigured();
  const auth = await getAuthInstance();
  if (!auth) throw new Error(DEFAULT_SETTINGS_UNCONFIGURED_NOTE);
  const { sendPasswordResetEmail } = await import("firebase/auth");
  await sendPasswordResetEmail(auth, email);
}

export async function firebaseGetIdToken(forceRefresh = false): Promise<string | null> {
  if (!FIREBASE_CONFIGURED) return null;
  const auth = await getAuthInstance();
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
}
