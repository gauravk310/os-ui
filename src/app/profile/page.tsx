"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { UserPublic } from "@/lib/backend";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setUser(data.user ?? null);
        } else {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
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

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.dispatchEvent(new Event("auth-changed"));
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-5 font-sans sm:px-8 sm:py-6">
        <div
          role="status"
          aria-label="Loading profile"
          className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-blue-600"
        />
      </main>
    );
  }

  if (!user) {
    return null;
  }

  const initials = user.name
    ? user.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "U";

  return (
    <main className="flex flex-1 flex-col bg-slate-50 px-4 py-5 font-sans sm:px-8 sm:py-6">
      <div className="mx-auto w-full max-w-lg space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-lg font-bold text-blue-600">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-bold text-slate-900">
                  {user.name || "Host"}
                </h1>
                <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-700">
                  {user.role}
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm text-slate-500">
                {user.email}
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <dt className="text-xs font-medium text-slate-500">Name</dt>
              <dd className="truncate font-semibold text-slate-900">
                {user.name || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="truncate font-semibold text-slate-900">
                {user.email}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <dt className="text-xs font-medium text-slate-500">Role</dt>
              <dd className="font-semibold capitalize text-slate-900">
                {user.role}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-100"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            Log out
          </button>
        </div>
      </div>
    </main>
  );
}
