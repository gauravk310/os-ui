"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { EmailInput } from "@/components/originkit/Inputs/emailInput";
import { Input } from "@/components/originkit/Inputs/input";
import { PasswordInput } from "@/components/originkit/Inputs/passwordInput";
import PhoneInput, { isValidTenDigitPhone } from "@/components/PhoneInput";
import type { OrganizationPublic, UserPublic } from "@/lib/backend";

interface HostItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  createdAt: string;
}

export function HostsSection() {
  const router = useRouter();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [organization, setOrganization] = useState<OrganizationPublic | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [hosts, setHosts] = useState<HostItem[]>([]);
  const [hostsLoading, setHostsLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchOrganization() {
    try {
      const res = await fetch("/api/organization/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrganization(data.organization ?? null);
      } else {
        setOrganization(null);
      }
    } catch {
      setOrganization(null);
    }
  }

  async function fetchHosts() {
    setHostsLoading(true);
    try {
      const res = await fetch("/api/hosts", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setHosts(data.hosts ?? []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setHostsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          const currentUser: UserPublic | null = data.user ?? null;
          setUser(currentUser);
          if (
            currentUser &&
            (currentUser.role === "organizer" ||
              currentUser.role === "superadmin")
          ) {
            fetchHosts();
            fetchOrganization();
          } else {
            setHosts([]);
            setOrganization(null);
          }
        } else {
          setUser(null);
          setHosts([]);
          setOrganization(null);
        }
      } catch {
        if (active) {
          setUser(null);
          setHosts([]);
          setOrganization(null);
        }
      } finally {
        if (active) setAuthLoading(false);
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
    if (!modalOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  function openModal() {
    setError(null);
    setName("");
    setCountryCode("+91");
    setPhone("");
    setEmail("");
    setPassword("");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidTenDigitPhone(phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/hosts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone: `${countryCode}${phone}`, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create host");
        return;
      }

      setHosts((prev) => [data.host, ...prev]);
      setModalOpen(false);

      await Swal.fire({
        icon: "success",
        title: "Host added!",
        text: `${data.host.name} has been created with role host.`,
        confirmButtonText: "OK",
        confirmButtonColor: "#0f172a",
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  if (authLoading || !user) {
    return null;
  }

  if (user.role !== "organizer" && user.role !== "superadmin") {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-900">Access restricted</p>
        <p className="mt-1 text-sm text-slate-500">
          You don&apos;t have permission to manage hosts.
        </p>
      </div>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl space-y-8">
      {/* Simple Organization Landing Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {organization?.logoURL ? (
              <img
                src={organization.logoURL}
                alt={organization.name}
                className="h-14 w-14 rounded-2xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white shadow-xs">
                {(organization?.name || user.name || "O").charAt(0).toUpperCase()}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {organization?.name || "Organization"}
                </h1>
                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium capitalize text-blue-600">
                  {user.role}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                <span>Managed by {user.name}</span>
                {organization?.instagram && (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    {organization.instagram}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
              <p className="text-xs font-medium text-slate-500">Hosts</p>
              <p className="text-lg font-bold text-slate-900">{hosts.length}</p>
            </div>

            <button
              type="button"
              onClick={openModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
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
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
              Add Host
            </button>
          </div>
        </div>
      </div>

      {/* Hosts Section */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Hosts
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Create and manage hosts for your organization.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {hostsLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading hosts...
          </div>
        ) : hosts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No hosts yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Click &ldquo;Add Host&rdquo; to create your first host.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Phone</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hosts.map((host) => (
                  <tr
                    key={host.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {host.name}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {host.phone}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {host.email}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                        {host.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Add Host</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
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
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Create a new user with the host role.
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <Input
                id="host-name"
                label="Name"
                required
                value={name}
                onChange={setName}
                colors={{ focus: "#2563eb" }}
              />

              <div>
                <label
                  htmlFor="host-phone"
                  className="block text-sm font-medium text-slate-700"
                >
                  Phone
                </label>
                <PhoneInput
                  id="host-phone"
                  countryCode={countryCode}
                  onCountryCodeChange={setCountryCode}
                  phoneNumber={phone}
                  onPhoneNumberChange={setPhone}
                  variant="bordered"
                />
              </div>

              <EmailInput
                id="host-email"
                label="Email"
                required
                value={email}
                onChange={setEmail}
                colors={{ focus: "#2563eb" }}
              />

              <PasswordInput
                id="host-password"
                label="Password"
                required
                autoComplete="new-password"
                value={password}
                onChange={setPassword}
                colors={{ focus: "#2563eb" }}
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
