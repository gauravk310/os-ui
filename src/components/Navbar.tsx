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
    pathname === "/login" ||
    pathname === "/organizer-signup" ||
    pathname.startsWith("/join/");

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

  function handleMobileCreateLobby() {
    if (pathname === "/lobby") {
      window.dispatchEvent(new CustomEvent("open-new-lobby"));
    } else {
      router.push("/lobby?new=1");
    }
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

  const isHostView = Boolean(user && user.role !== "organizer");
  const isLobbyDetail = pathname.startsWith("/lobby/");
  const isTeamsTab = searchParams.get("tab") === "teams";

  return (
    <>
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
                  className={`hidden h-full items-center border-b-2 text-sm transition-colors md:inline-flex ${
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
                      className={`hidden h-full items-center border-b-2 text-sm transition-colors md:inline-flex ${
                        searchParams.get("tab") !== "teams"
                          ? "border-blue-600 font-semibold text-blue-600"
                          : "border-transparent font-medium text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Details
                    </Link>
                    <Link
                      href={`${pathname}?tab=teams`}
                      className={`hidden h-full items-center border-b-2 text-sm transition-colors md:inline-flex ${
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

    {isHostView && user && (
      <nav
        aria-label="Mobile host navigation"
        className="order-last z-40 w-full shrink-0 md:hidden"
      >
        <div className="flex h-16 w-full items-center justify-around border-t border-slate-200/90 bg-white px-4 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
          {isLobbyDetail ? (
            <>
              <Link
                href={`${pathname}?tab=details`}
                className={`flex min-w-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  !isTeamsTab
                    ? "text-blue-600"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" x2="8" y1="13" y2="13" />
                  <line x1="16" x2="8" y1="17" y2="17" />
                </svg>
                <span>Details</span>
              </Link>

              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent(
                      isTeamsTab ? "open-add-team" : "open-edit-lobby"
                    )
                  )
                }
                aria-label={isTeamsTab ? "Add team" : "Edit lobby details"}
                className="-mt-7 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-600/35 ring-4 ring-white transition-transform active:scale-95"
              >
                {isTeamsTab ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                )}
              </button>

              <Link
                href={`${pathname}?tab=teams`}
                className={`flex min-w-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isTeamsTab
                    ? "text-blue-600"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Teams</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/lobby"
                className={`flex min-w-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  pathname === "/lobby"
                    ? "text-blue-600"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <rect width="7" height="7" x="3" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="14" rx="1" />
                  <rect width="7" height="7" x="3" y="14" rx="1" />
                </svg>
                <span>Lobbies</span>
              </Link>

              <button
                type="button"
                onClick={handleMobileCreateLobby}
                aria-label="Create new lobby"
                className="-mt-7 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-600/35 ring-4 ring-white transition-transform active:scale-95"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                >
                  <path d="M5 12h14" />
                  <path d="M12 5v14" />
                </svg>
              </button>

              <Link
                href="/profile"
                className={`flex min-w-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  pathname === "/profile"
                    ? "text-blue-600"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span>Profile</span>
              </Link>
            </>
          )}
        </div>
      </nav>
    )}
    </>
  );
}
