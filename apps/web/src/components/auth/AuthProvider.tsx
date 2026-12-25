"use client";

import type { MeResponse } from "@company/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiFetch, getErrorMessage } from "../../lib/api";
import { FIREBASE_CONFIGURED, PUBLIC_API_URL } from "../../lib/config";
import {
  firebaseGetIdToken,
  firebaseSendPasswordReset,
  firebaseSignIn,
  firebaseSignOut,
  firebaseSignUp,
  subscribeToFirebaseAuth,
  type FirebaseIdentity,
} from "../../lib/firebase";

export interface AuthContextValue {
  /** False when NEXT_PUBLIC_FIREBASE_* values are missing. */
  configured: boolean;
  /** True while the initial Firebase state or a /me sync is in flight. */
  loading: boolean;
  user: MeResponse | null;
  authEmail: string | null;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(FIREBASE_CONFIGURED);
  const [user, setUser] = useState<MeResponse | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const activeRef = useRef(true);

  const loadMe = useCallback(async (forceRefresh = false): Promise<MeResponse | null> => {
    const token = await firebaseGetIdToken(forceRefresh);
    if (!token) {
      throw new Error("Sign-in did not return an ID token.");
    }
    const envelope = await apiFetch<MeResponse>(PUBLIC_API_URL, "/me", { token });
    return envelope.data;
  }, []);

  const refreshMe = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      const me = await loadMe(true);
      if (activeRef.current) setUser(me);
    } catch (err) {
      if (activeRef.current) {
        setUser(null);
        setError(getErrorMessage(err, "The account profile could not be loaded."));
      }
    }
  }, [loadMe]);

  useEffect(() => {
    activeRef.current = true;
    if (!FIREBASE_CONFIGURED) {
      setLoading(false);
      return;
    }

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    const handleIdentity = (identity: FirebaseIdentity | null) => {
      if (cancelled) return;
      setAuthEmail(identity?.email ?? null);
      if (!identity) {
        setUser(null);
        setError(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      loadMe(false)
        .then((me) => {
          if (cancelled) return;
          setUser(me);
          setError(null);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setUser(null);
          setError(getErrorMessage(err, "The account profile could not be loaded."));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    };

    subscribeToFirebaseAuth(handleIdentity)
      .then((fn) => {
        if (cancelled) fn();
        else unsubscribe = fn;
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err, "Sign-in could not be initialised."));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      activeRef.current = false;
      unsubscribe?.();
    };
  }, [loadMe]);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: FIREBASE_CONFIGURED,
      loading,
      user,
      authEmail,
      error,
      signIn: async (email, password) => {
        await firebaseSignIn(email, password);
      },
      signUp: async (email, password, displayName) => {
        await firebaseSignUp(email, password, displayName);
      },
      signOut: async () => {
        await firebaseSignOut();
        setUser(null);
        setError(null);
      },
      resetPassword: async (email) => {
        await firebaseSendPasswordReset(email);
      },
      getIdToken: async (forceRefresh = false) => firebaseGetIdToken(forceRefresh),
      refreshMe,
    }),
    [loading, user, authEmail, error, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}

/** Map Firebase client error codes to plain-language messages. */
export function authErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = String((error as { code?: unknown }).code ?? "");
    switch (code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "The email or password is not correct.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/email-already-in-use":
        return "An account already exists for this email. Sign in instead.";
      case "auth/weak-password":
        return "Use a password with at least 6 characters.";
      case "auth/too-many-requests":
        return "Too many attempts. Wait a moment and try again.";
      case "auth/network-request-failed":
        return "The authentication service could not be reached. Check your connection.";
      case "auth/user-disabled":
        return "This account is disabled.";
      case "auth/missing-email":
        return "Enter your email address first.";
      default:
        break;
    }
  }
  return getErrorMessage(error, "Authentication failed. Try again.");
}
