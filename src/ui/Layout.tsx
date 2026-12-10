"use client";

import { APP_TITLE } from "@/constants/config";
import { useAuth } from "@/context/AuthContext";

/** Page frame: title, signed-in email and sign-out. */
export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">{APP_TITLE}</h1>
        <div className="flex items-center gap-3 text-sm text-neutral-600">
          {user.email}
          <button onClick={logout} className="underline">
            Sign out
          </button>
        </div>
      </header>
      {children}
    </main>
  );
}
