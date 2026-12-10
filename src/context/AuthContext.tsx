"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { User } from "@/constants/types";
import { api } from "@/helpers/apiInstance";

type AuthState = { user: User; logout: () => Promise<void> };

const AuthContext = createContext<AuthState | null>(null);

/** Loads the signed-in user; sends visitors without a session to /login. Renders nothing until known. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    api<{ user: User }>("/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => router.replace("/login"));
  }, [router]);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    router.replace("/login");
  }, [router]);

  if (!user) return null;
  return <AuthContext.Provider value={{ user, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
