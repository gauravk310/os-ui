"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { EmailInput } from "@/components/originkit/Inputs/emailInput";
import { Input } from "@/components/originkit/Inputs/input";
import { PasswordInput } from "@/components/originkit/Inputs/passwordInput";
import PhoneInput, { isValidTenDigitPhone } from "@/components/PhoneInput";

export default function OrganizerSignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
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

    if (!isValidTenDigitPhone(phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/organizer-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: `${countryCode}${phone}`,
          password,
          organizationName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Organizer sign up failed");
        return;
      }

      window.dispatchEvent(new Event("auth-changed"));
      await Swal.fire({
        icon: "success",
        title: "Organization created!",
        text: "Your organizer account and organization are ready.",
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
            <p className="text-xs text-slate-500">Organizer Onboarding</p>
          </div>
        </Link>
      </header>

      {/* Centered Organizer Signup Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[480px] rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600">
            Organizer Sign Up
          </span>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Create Organizer Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Register your account and set up your organization.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <Input
              id="org-user-name"
              label="Name"
              required
              autoComplete="name"
              value={name}
              onChange={setName}
              colors={{ focus: "#2563eb" }}
            />

            <div>
              <label
                htmlFor="org-user-phone"
                className="block text-sm font-medium text-slate-700"
              >
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <PhoneInput
                id="org-user-phone"
                countryCode={countryCode}
                onCountryCodeChange={setCountryCode}
                phoneNumber={phone}
                onPhoneNumberChange={setPhone}
              />
            </div>

            <EmailInput
              id="org-user-email"
              label="Email"
              required
              autoComplete="email"
              value={email}
              onChange={setEmail}
              colors={{ focus: "#2563eb" }}
            />

            <PasswordInput
              id="org-user-password"
              label="Password"
              required
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
              colors={{ focus: "#2563eb" }}
            />

            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Organization Details
              </p>

              <Input
                id="org-name"
                label="Organization Name"
                required
                value={organizationName}
                onChange={setOrganizationName}
                colors={{ focus: "#2563eb" }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Creating organization..." : "Create Organizer Account"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-500">
            <p>
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-blue-600 underline-offset-4 hover:underline"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>

      <footer className="flex w-full flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-slate-400 sm:flex-row sm:px-10">
        <span>OS</span>
        <span>Organizer Onboarding</span>
      </footer>
    </div>
  );
}
