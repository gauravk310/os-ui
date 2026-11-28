"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { UserPublic } from "@/lib/backend";

export function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isLoginPage =
    pathname === "/login" || pathname === "/organizer-signup";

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
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    window.dispatchEvent(new Event("auth-changed"));
    router.push("/login");
    router.refresh();
  }

  if (isLoginPage) {
    return null;
  }

  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "U";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <nav className="flex h-16 w-full items-center justify-between px-6 sm:px-8">
        <div className="flex h-full items-center gap-8">
          <Link
            href={
              !user
                ? "/login"
                : user.role === "organizer" || user.role === "superadmin"
                  ? "/"
                  : "/lobby"
            }
            className="flex items-center gap-2 transition-opacity hover:opacity-85"
          >
            <Image
              src="/logo.png"
              alt="OS"
              width={40}
              height={40}
              className="object-contain"
              style={{ width: "auto", height: "36px" }}
              priority
            />
          </Link>

          <div className="flex h-full items-center gap-6">
            {(user?.role === "organizer" || user?.role === "superadmin") && (
              <Link
                href="/"
                className={`inline-flex h-full items-center border-b-2 text-sm transition-colors ${
                  pathname === "/"
                    ? "border-blue-600 font-semibold text-blue-600"
                    : "border-transparent font-medium text-slate-500 hover:text-slate-900"
                }`}
              >
                Hosts
              </Link>
            )}
            {user && user.role !== "organizer" && (
              <>
                <Link
                  href="/lobby"
                  className={`inline-flex h-full items-center border-b-2 text-sm transition-colors ${
                    pathname === "/lobby"
                      ? "border-blue-600 font-semibold text-blue-600"
                      : "border-transparent font-medium text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Lobby
                </Link>
                {pathname.startsWith("/lobby/") && (
                  <>
                    <Link
                      href={`${pathname}?tab=details`}
                      className={`inline-flex h-full items-center border-b-2 text-sm transition-colors ${
                        searchParams.get("tab") !== "teams"
                          ? "border-blue-600 font-semibold text-blue-600"
                          : "border-transparent font-medium text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Details
                    </Link>
                    <Link
                      href={`${pathname}?tab=teams`}
                      className={`inline-flex h-full items-center border-b-2 text-sm transition-colors ${
                        searchParams.get("tab") === "teams"
                          ? "border-blue-600 font-semibold text-blue-600"
                          : "border-transparent font-medium text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Teams
                    </Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-200" />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Open profile menu"
                aria-expanded={menuOpen}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-600">
                  {initials}
                </span>
                <span className="hidden text-xs font-semibold text-slate-800 sm:inline">
                  {user.name || user.email}
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-slate-400"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg ring-1 ring-slate-900/5">
                  <div className="px-3 py-2">
                    {user.name && (
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user.name}
                      </p>
                    )}
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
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
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
