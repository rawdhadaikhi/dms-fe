// src/context/AuthContext.tsx
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { authService } from "../services/auth.services";

interface AuthContextValue {
  email:           string | null;
  role:            string | null;   // NEW: "admin" | "user" | null
  userId:          string | null;   // NEW: MongoDB _id
  isAuthenticated: boolean;
  isAdmin:         boolean;         // NEW: shortcut for role === "admin"
  login:    (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout:   () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email,  setEmail]  = useState<string | null>(authService.currentEmail());
  const [role,   setRole]   = useState<string | null>(authService.currentRole());
  const [userId, setUserId] = useState<string | null>(authService.currentUserId());

  // Sync state if another tab logs in / out
  useEffect(() => {
    const onStorage = () => {
      setEmail(authService.currentEmail());
      setRole(authService.currentRole());
      setUserId(authService.currentUserId());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      email,
      role,
      userId,
      isAuthenticated: Boolean(email),
      isAdmin: role === "admin",

      async login(e, p) {
        await authService.login(e, p);
        setEmail(authService.currentEmail());
        setRole(authService.currentRole());
        setUserId(authService.currentUserId());
      },

      async register(e, p) {
        await authService.register(e, p);
      },

      logout() {
        authService.logout();
        setEmail(null);
        setRole(null);
        setUserId(null);
      },
    }),
    [email, role, userId]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}