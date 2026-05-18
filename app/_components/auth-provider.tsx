"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import { toAuthUser, type AuthUser, type UserRole } from "@/lib/pocketbase/types";

type AuthContextValue = {
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  user: AuthUser | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  hasRole: (roles: UserRole[]) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;
    const pb = getBrowserPocketBase();

    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(toAuthUser(record));
    }, true);

    async function refreshSession() {
      if (!pb.authStore.isValid) {
        if (active) {
          setIsReady(true);
        }
        return;
      }

      if (active) {
        setIsReady(true);
      }

      try {
        await pb.collection("users").authRefresh();
      } catch {
        pb.authStore.clear();
      }
    }

    refreshSession();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setError(null);
    setIsLoading(true);

    try {
      const pb = getBrowserPocketBase();
      await pb.collection("users").authWithOAuth2({ provider: "google" });
      setUser(toAuthUser(pb.authStore.record));
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo iniciar sesion con Google.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    const pb = getBrowserPocketBase();
    pb.authStore.clear();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (roles: UserRole[]) => {
      return Boolean(user?.role && roles.includes(user.role));
    },
    [user],
  );

  const value = useMemo(
    () => ({ isReady, isLoading, error, user, loginWithGoogle, logout, hasRole }),
    [error, hasRole, isLoading, isReady, loginWithGoogle, logout, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
