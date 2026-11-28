"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { EmailInput } from "@/components/originkit/Inputs/emailInput";
import { PasswordInput } from "@/components/originkit/Inputs/passwordInput";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setIsAuthenticated(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }

      window.dispatchEvent(new Event("auth-changed"));
      await Swal.fire({
        icon: "success",
        title: "Logged in!",
        text: "You have signed in successfully.",
        confirmButtonText: "Continue",
        confirmButtonColor: "#2563eb",
      });

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-1 flex-col justify-between bg-[#f8fafc] font-sans text-slate-900"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(148, 163, 184, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.12) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    >
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between px-6 py-5 sm:px-10">
        <Link
          href={isAuthenticated ? "/" : "/login"}
          className="flex items-center gap-3 transition-opacity hover:opacity-85"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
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
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          <div>
            <p className="text-base font-bold leading-tight tracking-tight text-slate-900">
              OS
            </p>
            <p className="text-xs text-slate-500">Welcome to OS</p>
          </div>
        </Link>
      </header>

      {/* Centered Login Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600">
            OS Portal
          </span>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Log in
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your email and password.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <EmailInput
              id="email"
              label="Email"
              required
              autoComplete="email"
              value={email}
              onChange={setEmail}
              colors={{ focus: "#2563eb" }}
            />

            <PasswordInput
              id="password"
              label="Password"
              required
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              colors={{ focus: "#2563eb" }}
            />

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" x2="3" y1="12" y2="12" />
              </svg>
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>

          <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3.5 text-xs text-slate-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0 text-slate-400"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <p>
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-medium text-blue-600 underline-offset-4 hover:underline"
              >
                Sign up
              </Link>
            </p>
          </div>

          <div className="mt-3 text-center">
            <Link
              href="/organizer-signup"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-blue-600 hover:underline"
            >
              Sign up as an organizer
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="flex w-full flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-slate-400 sm:flex-row sm:px-10">
        <span>OS</span>
        <span>Secure Account Sign In</span>
      </footer>
    </div>
  );
}
