"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { UserPublic } from "@/lib/backend";

export function UserAuthCard() {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          setUser(data.user ?? null);
        }
      } catch {
        // Ignore network errors on initial check
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSession();

    const handleAuthChanged = () => {
      loadSession();
    };
    window.addEventListener("auth-changed", handleAuthChanged);

    return () => {
      active = false;
      window.removeEventListener("auth-changed", handleAuthChanged);
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.dispatchEvent(new Event("auth-changed"));
  }

  if (loading) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
        Loading your account...
      </div>
    );
  }

  if (user) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-2xl font-semibold tracking-tight text-slate-900">
          Hello, {user.name || "there"}!
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as {user.email}
        </p>
        <div className="mt-2 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
          {user.role ?? "player"}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-5 rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-600">
        You are not signed in yet.
      </p>
      <div className="mt-4 flex items-center justify-center gap-3">
        <Link
          href="/login"
          className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Sign up
        </Link>
      </div>
    </div>
  );
}
