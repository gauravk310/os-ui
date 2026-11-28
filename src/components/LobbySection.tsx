"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { Input } from "@/components/originkit/Inputs/input";
import type {
  GameMode,
  LobbyMode,
  LobbyPublic,
  PrizePoolEntry,
  UserPublic,
} from "@/lib/backend";

const LOBBY_MODES: LobbyMode[] = ["solo", "duo", "trio", "squad"];
const GAME_MODES: { value: GameMode; label: string }[] = [
  { value: "BATTEL_ROYAL", label: "Battle Royal" },
  { value: "CS_MODE", label: "CS Mode" },
];

export function formatGameMode(mode: GameMode): string {
  return mode === "CS_MODE" ? "CS Mode" : "Battle Royal";
}

export function LobbySection() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [lobbies, setLobbies] = useState<LobbyPublic[]>([]);
  const [lobbiesLoading, setLobbiesLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(
    () => searchParams.get("new") === "1"
  );
  const [name, setName] = useState("");
  const [lobbyMode, setLobbyMode] = useState<LobbyMode>("squad");
  const [gameMode, setGameMode] = useState<GameMode>("BATTEL_ROYAL");
  const [entryFee, setEntryFee] = useState("");
  const [noOfMatches, setNoOfMatches] = useState("");
  const [noOfSlots, setNoOfSlots] = useState("12");
  const [startTime, setStartTime] = useState("");
  const [idpTime, setIdpTime] = useState("");
  const [prizePool, setPrizePool] = useState<{ position: number; price: string }[]>([]);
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
    if (!authLoading && !user) {
      router.replace("/login");
    } else if (!authLoading && user && user.role === "organizer") {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  function openModal() {
    setError(null);
    setName("");
    setLobbyMode("squad");
    setGameMode("BATTEL_ROYAL");
    setEntryFee("");
    setNoOfMatches("");
    setNoOfSlots("12");
    setStartTime("");
    setIdpTime("");
    setPrizePool([]);
    setModalOpen(true);
  }

  useEffect(() => {
    if (searchParams.get("new") === "1" && !authLoading && user && user.role !== "organizer") {
      router.replace("/lobby");
    }
  }, [searchParams, authLoading, user, router]);

  useEffect(() => {
    const handleOpenNewLobby = () => {
      openModal();
    };
    window.addEventListener("open-new-lobby", handleOpenNewLobby);
    return () => {
      window.removeEventListener("open-new-lobby", handleOpenNewLobby);
    };
  }, []);

  async function handleCloseModal() {
    const hasChanges =
      name.trim() !== "" ||
      entryFee.trim() !== "" ||
      noOfMatches.trim() !== "" ||
      startTime.trim() !== "" ||
      idpTime.trim() !== "" ||
      lobbyMode !== "squad" ||
      gameMode !== "BATTEL_ROYAL" ||
      noOfSlots !== "12" ||
      prizePool.length > 0;

    if (hasChanges) {
      const result = await Swal.fire({
        icon: "warning",
        title: "Discard lobby details?",
        text: "You have unsaved changes. Are you sure you want to close?",
        showCancelButton: true,
        confirmButtonText: "Yes, close",
        cancelButtonText: "Keep editing",
        confirmButtonColor: "#dc2626",
      });
      if (!result.isConfirmed) return;
    }

    setModalOpen(false);
  }

  const slotCount = Math.max(1, Number(noOfSlots) || 1);

  function addPrizeRow() {
    const nextPos = Math.min(prizePool.length + 1, slotCount);
    setPrizePool((prev) => [...prev, { position: nextPos, price: "" }]);
  }

  function updatePrizeRow(
    index: number,
    patch: Partial<{ position: number; price: string }>
  ) {
    setPrizePool((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  }

  function removePrizeRow(index: number) {
    setPrizePool((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const parsedPool: PrizePoolEntry[] = prizePool
      .filter((row) => row.price.trim() !== "")
      .map((row) => ({
        position: row.position,
        price: Number(row.price),
      }));

    try {
      const res = await fetch("/api/lobbies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          lobbyMode,
          gameMode,
          entryFee: Number(entryFee),
          noOfMatches: Number(noOfMatches),
          noOfSlots: Number(noOfSlots),
          startTime,
          idpTime,
          pricePoolDistribution: parsedPool,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create lobby");
        return;
      }

      setLobbies((prev) => [data.lobby, ...prev]);
      setModalOpen(false);

      const joinUrl = `${window.location.origin}/join/${data.lobby.id}`;
      const result = await Swal.fire({
        icon: "success",
        title: "Lobby created!",
        text: `${data.lobby.name} is ready. Share the registration link with players:`,
        input: "text",
        inputValue: joinUrl,
        inputAttributes: { readonly: "true" },
        showCancelButton: true,
        confirmButtonText: "Copy Link",
        cancelButtonText: "Done",
        confirmButtonColor: "#2563eb",
      });
      if (result.isConfirmed) {
        try {
          await navigator.clipboard.writeText(joinUrl);
        } catch {
          // Ignore clipboard errors
        }
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div
          role="status"
          aria-label="Loading lobbies"
          className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-blue-600"
        />
      </div>
    );
  }

  if (!user || user.role === "organizer") {
    return null;
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredLobbies = normalizedQuery
    ? lobbies.filter((lobby) => {
        const gameLabel = formatGameMode(lobby.gameMode).toLowerCase();
        return (
          lobby.name.toLowerCase().includes(normalizedQuery) ||
          lobby.lobbyMode.toLowerCase().includes(normalizedQuery) ||
          gameLabel.includes(normalizedQuery)
        );
      })
    : lobbies;

  return (
    <section className="w-full">
      <div className="hidden md:flex md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lobbies
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tap any lobby to edit its details or manage registered teams.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openModal}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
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
            New Lobby
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4 md:mt-5">
        <div className="relative w-full sm:max-w-md">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lobby by name or mode..."
            aria-label="Search lobbies"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
          />
        </div>
      </div>

      {lobbiesLoading ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">
          Loading lobbies...
        </div>
      ) : lobbies.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-sm font-medium text-slate-900">No lobbies yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Click &ldquo;New Lobby&rdquo; to create your first lobby.
          </p>
        </div>
      ) : filteredLobbies.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-sm font-medium text-slate-900">
            No matching lobbies
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different search term or clear your filter.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="mt-4 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredLobbies.map((lobby) => (
            <div
              key={lobby.id}
              onClick={() => router.push(`/lobby/${lobby.id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  router.push(`/lobby/${lobby.id}`);
                }
              }}
              className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm sm:p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        {lobby.name}
                      </h2>
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-700">
                        {lobby.lobbyMode}
                      </span>
                      <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                        {formatGameMode(lobby.gameMode)}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-600 sm:text-sm">
                      Entry Fee: <span className="font-medium text-slate-800">{lobby.entryFee}</span>
                      <span className="mx-1.5 text-slate-300">&bull;</span>
                      {lobby.noOfMatches} {lobby.noOfMatches === 1 ? "Match" : "Matches"}
                      <span className="mx-1.5 text-slate-300">&bull;</span>
                      {lobby.teams?.length ?? 0}/{lobby.noOfSlots} Teams
                    </p>

                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      <span>
                        IDP: {lobby.idpTime || "—"} &bull; Start:{" "}
                        {lobby.startTime || "—"}
                      </span>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50/80 text-blue-600 transition-colors"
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
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/lobby/${lobby.id}?tab=details`);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-600 transition-colors hover:border-blue-200 hover:bg-blue-50/60"
                >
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
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" x2="21" y1="14" y2="3" />
                  </svg>
                  Lobby Details
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/lobby/${lobby.id}?tab=teams`);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Manage Teams
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                New Lobby
              </h2>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close modal"
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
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
              Configure the lobby details below. Prize pool is optional and can be set later.
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <Input
                id="lobby-name"
                label="Lobby Name"
                required
                value={name}
                onChange={setName}
                colors={{ focus: "#2563eb" }}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="lobby-mode"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Lobby Mode
                  </label>
                  <select
                    id="lobby-mode"
                    value={lobbyMode}
                    onChange={(e) => setLobbyMode(e.target.value as LobbyMode)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm capitalize text-slate-900 outline-none focus:border-blue-600"
                  >
                    {LOBBY_MODES.map((m) => (
                      <option key={m} value={m} className="capitalize">
                        {m.charAt(0).toUpperCase() + m.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="game-mode"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Game Mode
                  </label>
                  <select
                    id="game-mode"
                    value={gameMode}
                    onChange={(e) => setGameMode(e.target.value as GameMode)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
                  >
                    {GAME_MODES.map((gm) => (
                      <option key={gm.value} value={gm.value}>
                        {gm.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  id="lobby-entry-fee"
                  label="Entry Fee"
                  type="number"
                  inputMode="decimal"
                  required
                  value={entryFee}
                  onChange={setEntryFee}
                  colors={{ focus: "#2563eb" }}
                />

                <Input
                  id="lobby-matches"
                  label="No. of Matches"
                  type="number"
                  inputMode="numeric"
                  required
                  value={noOfMatches}
                  onChange={setNoOfMatches}
                  colors={{ focus: "#2563eb" }}
                />

                <Input
                  id="lobby-slots"
                  label="No. of Slots"
                  type="number"
                  inputMode="numeric"
                  required
                  value={noOfSlots}
                  onChange={setNoOfSlots}
                  colors={{ focus: "#2563eb" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="lobby-idp-time"
                  label="IDP Time"
                  type="time"
                  required
                  value={idpTime}
                  onChange={setIdpTime}
                  colors={{ focus: "#2563eb" }}
                />

                <Input
                  id="lobby-start-time"
                  label="Start Time"
                  type="time"
                  required
                  value={startTime}
                  onChange={setStartTime}
                  colors={{ focus: "#2563eb" }}
                />
              </div>

              {/* Optional Prize Pool Distribution */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">
                      Prize Pool Distribution (Optional)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      You can also configure or update this later.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addPrizeRow}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
                  >
                    + Add Position
                  </button>
                </div>

                {prizePool.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {prizePool.map((row, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2"
                      >
                        <select
                          aria-label="Position"
                          value={row.position}
                          onChange={(e) =>
                            updatePrizeRow(index, {
                              position: Number(e.target.value),
                            })
                          }
                          className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                        >
                          {Array.from({ length: slotCount }, (_, i) => i + 1).map(
                            (pos) => (
                              <option key={pos} value={pos}>
                                Rank #{pos}
                              </option>
                            )
                          )}
                        </select>

                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="Prize amount"
                          value={row.price}
                          onChange={(e) =>
                            updatePrizeRow(index, { price: e.target.value })
                          }
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                        />

                        <button
                          type="button"
                          onClick={() => removePrizeRow(index)}
                          aria-label="Remove position"
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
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
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Create Lobby"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
