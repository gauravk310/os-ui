"use client";

import { FormEvent, useEffect, useState } from "react";
import Swal from "sweetalert2";
import type { UserPublic } from "@/lib/backend";

type TeamFormat = "solo" | "duo" | "trio" | "squad";
type LobbyMode = "Battle Royal" | "CS Mode";

interface LobbyItem {
  id: string;
  name: string;
  shift: string;
  time: string;
  price: number;
  no_of_matches: number;
  team_format: TeamFormat;
  mode: LobbyMode;
}

const TEAM_FORMATS: TeamFormat[] = ["solo", "duo", "trio", "squad"];
const LOBBY_MODES: LobbyMode[] = ["Battle Royal", "CS Mode"];

export function LobbySection() {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [lobbies, setLobbies] = useState<LobbyItem[]>([]);
  const [lobbiesLoading, setLobbiesLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [shift, setShift] = useState("");
  const [time, setTime] = useState("");
  const [price, setPrice] = useState("");
  const [noOfMatches, setNoOfMatches] = useState("");
  const [teamFormat, setTeamFormat] = useState<TeamFormat>("solo");
  const [mode, setMode] = useState<LobbyMode>("Battle Royal");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchLobbies() {
    setLobbiesLoading(true);
    try {
      const res = await fetch("/api/lobbies", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setLobbies(data.lobbies ?? []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLobbiesLoading(false);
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
          if (currentUser) {
            fetchLobbies();
          } else {
            setLobbies([]);
          }
        } else {
          setUser(null);
          setLobbies([]);
        }
      } catch {
        if (active) {
          setUser(null);
          setLobbies([]);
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
    setShift("");
    setTime("");
    setPrice("");
    setNoOfMatches("");
    setTeamFormat("solo");
    setMode("Battle Royal");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/lobbies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          shift,
          time,
          price: Number(price),
          no_of_matches: Number(noOfMatches),
          team_format: teamFormat,
          mode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create lobby");
        return;
      }

      setLobbies((prev) => [data.lobby, ...prev]);
      setModalOpen(false);

      await Swal.fire({
        icon: "success",
        title: "Lobby created!",
        text: `${data.lobby.name} has been saved.`,
        confirmButtonText: "OK",
        confirmButtonColor: "#0f172a",
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl p-8 text-center text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-slate-600">
          Please log in to view lobbies.
        </p>
      </div>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lobby
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create and manage game lobbies.
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-700"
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
          Create Lobby
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {lobbiesLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading lobbies...
          </div>
        ) : lobbies.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No lobbies yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Click &ldquo;Create Lobby&rdquo; to create your first lobby.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Shift</th>
                  <th className="px-6 py-3.5">Time</th>
                  <th className="px-6 py-3.5">Price</th>
                  <th className="px-6 py-3.5">No. of Matches</th>
                  <th className="px-6 py-3.5">Team Format</th>
                  <th className="px-6 py-3.5">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lobbies.map((lobby) => (
                  <tr
                    key={lobby.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {lobby.name}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {lobby.shift}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {lobby.time}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {lobby.price}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {lobby.no_of_matches}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                        {lobby.team_format}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                        {lobby.mode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Add Lobby
              </h2>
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
              Configure the lobby details below.
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="lobby-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Name
                </label>
                <input
                  id="lobby-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter lobby name"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lobby-shift"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Shift
                  </label>
                  <input
                    id="lobby-shift"
                    type="text"
                    required
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                    placeholder="e.g. Evening"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lobby-time"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Time
                  </label>
                  <input
                    id="lobby-time"
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lobby-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Price
                  </label>
                  <input
                    id="lobby-price"
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lobby-matches"
                    className="block text-sm font-medium text-slate-700"
                  >
                    No. of Matches
                  </label>
                  <input
                    id="lobby-matches"
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={noOfMatches}
                    onChange={(e) => setNoOfMatches(e.target.value)}
                    placeholder="1"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lobby-team-format"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Team Format
                  </label>
                  <select
                    id="lobby-team-format"
                    value={teamFormat}
                    onChange={(e) =>
                      setTeamFormat(e.target.value as TeamFormat)
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm capitalize text-slate-900 outline-none focus:border-slate-900"
                  >
                    {TEAM_FORMATS.map((format) => (
                      <option key={format} value={format} className="capitalize">
                        {format.charAt(0).toUpperCase() + format.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lobby-mode"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Mode
                  </label>
                  <select
                    id="lobby-mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as LobbyMode)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                  >
                    {LOBBY_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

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
