"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { Input } from "@/components/originkit/Inputs/input";
import type {
  GameMode,
  LobbyMode,
  LobbyPublic,
  PrizePoolEntry,
} from "@/lib/backend";
import { formatGameMode } from "@/components/LobbySection";

const LOBBY_MODES: LobbyMode[] = ["solo", "duo", "trio", "squad"];
const GAME_MODES: { value: GameMode; label: string }[] = [
  { value: "BATTEL_ROYAL", label: "Battle Royal" },
  { value: "CS_MODE", label: "CS Mode" },
];

export function LobbyDetailSection({ lobbyId }: { lobbyId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") === "teams" ? "teams" : "details";
  const [lobby, setLobby] = useState<LobbyPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingPool, setEditingPool] = useState(false);
  const [poolDraft, setPoolDraft] = useState<{ position: number; price: string }[]>(
    []
  );
  const [savingPool, setSavingPool] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editLobbyMode, setEditLobbyMode] = useState<LobbyMode>("squad");
  const [editGameMode, setEditGameMode] = useState<GameMode>("BATTEL_ROYAL");
  const [editEntryFee, setEditEntryFee] = useState("");
  const [editMatches, setEditMatches] = useState("");
  const [editSlots, setEditSlots] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [editIdpTime, setEditIdpTime] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadLobby() {
      try {
        const res = await fetch(`/api/lobbies/${lobbyId}`, {
          cache: "no-store",
        });
        if (!active) return;

        if (res.status === 401) {
          router.replace("/login");
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to load lobby");
          return;
        }

        setLobby(data.lobby);
      } catch {
        if (active) setError("Network error. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLobby();
    return () => {
      active = false;
    };
  }, [lobbyId, router]);

  function openEditModal() {
    if (!lobby) return;
    setEditError(null);
    setEditName(lobby.name);
    setEditLobbyMode(lobby.lobbyMode);
    setEditGameMode(lobby.gameMode);
    setEditEntryFee(String(lobby.entryFee));
    setEditMatches(String(lobby.noOfMatches));
    setEditSlots(String(lobby.noOfSlots));
    setEditStartTime(lobby.startTime || "");
    setEditIdpTime(lobby.idpTime || "");
    setEditModalOpen(true);
  }

  async function handleCloseEditModal() {
    if (lobby) {
      const hasChanges =
        editName !== lobby.name ||
        editLobbyMode !== lobby.lobbyMode ||
        editGameMode !== lobby.gameMode ||
        editEntryFee !== String(lobby.entryFee) ||
        editMatches !== String(lobby.noOfMatches) ||
        editSlots !== String(lobby.noOfSlots) ||
        editStartTime !== (lobby.startTime || "") ||
        editIdpTime !== (lobby.idpTime || "");

      if (hasChanges) {
        const result = await Swal.fire({
          icon: "warning",
          title: "Discard changes?",
          text: "You have unsaved edits. Are you sure you want to close?",
          showCancelButton: true,
          confirmButtonText: "Yes, close",
          cancelButtonText: "Keep editing",
          confirmButtonColor: "#dc2626",
        });
        if (!result.isConfirmed) return;
      }
    }
    setEditModalOpen(false);
  }

  async function saveDetails(e: FormEvent) {
    e.preventDefault();
    if (!lobby) return;
    setEditError(null);
    setSavingDetails(true);

    try {
      const res = await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          lobbyMode: editLobbyMode,
          gameMode: editGameMode,
          entryFee: Number(editEntryFee),
          noOfMatches: Number(editMatches),
          noOfSlots: Number(editSlots),
          startTime: editStartTime,
          idpTime: editIdpTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error ?? "Failed to update lobby details");
        return;
      }

      setLobby(data.lobby);
      setEditModalOpen(false);
    } catch {
      setEditError("Network error. Please try again.");
    } finally {
      setSavingDetails(false);
    }
  }

  function startEditPool() {
    if (!lobby) return;
    setPoolDraft(
      lobby.pricePoolDistribution.map((item) => ({
        position: item.position,
        price: String(item.price),
      }))
    );
    setEditingPool(true);
  }

  function addDraftRow() {
    if (!lobby) return;
    const nextPos = Math.min(poolDraft.length + 1, Math.max(1, lobby.noOfSlots));
    setPoolDraft((prev) => [...prev, { position: nextPos, price: "" }]);
  }

  async function savePool(e: FormEvent) {
    e.preventDefault();
    if (!lobby) return;
    setSavingPool(true);

    const parsed: PrizePoolEntry[] = poolDraft
      .filter((row) => row.price.trim() !== "")
      .map((row) => ({
        position: row.position,
        price: Number(row.price),
      }));

    try {
      const res = await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pricePoolDistribution: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        await Swal.fire({
          icon: "error",
          title: "Error",
          text: data.error ?? "Failed to update prize pool",
        });
        return;
      }

      setLobby(data.lobby);
      setEditingPool(false);
    } catch {
      await Swal.fire({
        icon: "error",
        title: "Network error",
        text: "Please try again.",
      });
    } finally {
      setSavingPool(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl p-8 text-center text-sm text-slate-500">
        Loading lobby...
      </div>
    );
  }

  if (error || !lobby) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-900">
          {error ?? "Lobby not found"}
        </p>
        <Link
          href="/lobby"
          className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Lobbies
        </Link>
      </div>
    );
  }

  const slotCount = Math.max(1, lobby.noOfSlots);

  return (
    <section className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/lobby"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            ← Back to Lobbies
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {lobby.name}
            </h1>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
              {lobby.lobbyMode}
            </span>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              {formatGameMode(lobby.gameMode)}
            </span>
          </div>
        </div>
      </div>

      {/* Section 1: Lobby Details */}
      {activeTab === "details" && (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Lobby Details
            </h2>
            <p className="text-xs text-slate-500">
              Configuration and prize pool distribution for this lobby.
            </p>
          </div>
          <button
            type="button"
            onClick={openEditModal}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
          >
            Edit Details
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Lobby Mode</dt>
            <dd className="mt-1 text-sm font-semibold capitalize text-slate-900">
              {lobby.lobbyMode}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Game Mode</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {formatGameMode(lobby.gameMode)}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Entry Fee</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {lobby.entryFee}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Matches</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {lobby.noOfMatches}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Slots</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {lobby.noOfSlots}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">IDP Time</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {lobby.idpTime || "—"}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Start Time</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {lobby.startTime || "—"}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Teams Joined</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {lobby.teams.length} / {lobby.noOfSlots}
            </dd>
          </div>
        </dl>

        {/* Prize Pool Distribution */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Prize Pool Distribution
            </h3>
            {!editingPool && (
              <button
                type="button"
                onClick={startEditPool}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
              >
                {lobby.pricePoolDistribution.length > 0
                  ? "Edit Prize Pool"
                  : "Set Prize Pool"}
              </button>
            )}
          </div>

          {editingPool ? (
            <form onSubmit={savePool} className="mt-3 space-y-3">
              {poolDraft.length === 0 && (
                <p className="text-xs text-slate-500">
                  No positions added yet. Click &ldquo;+ Add Position&rdquo; below.
                </p>
              )}
              {poolDraft.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    aria-label="Position"
                    value={row.position}
                    onChange={(e) =>
                      setPoolDraft((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, position: Number(e.target.value) }
                            : r
                        )
                      )
                    }
                    className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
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
                    required
                    placeholder="Prize amount"
                    value={row.price}
                    onChange={(e) =>
                      setPoolDraft((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, price: e.target.value } : r
                        )
                      )
                    }
                    className="w-44 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPoolDraft((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={addDraftRow}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  + Add Position
                </button>
                <button
                  type="submit"
                  disabled={savingPool}
                  className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingPool ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPool(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : lobby.pricePoolDistribution.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              Prize pool distribution not set yet.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {lobby.pricePoolDistribution.map((entry, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-700">
                    Rank #{entry.position}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-bold text-blue-600">{entry.price}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Section 2: Teams */}
      {activeTab === "teams" && (
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Teams</h2>
          <p className="text-xs text-slate-500">
            Registered teams, slot status, payment status, and teammates.
          </p>
        </div>

        {lobby.teams.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No teams yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Teams joining this lobby will appear here with their slot and payment status.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Slot #</th>
                  <th className="px-6 py-3.5">Team Name</th>
                  <th className="px-6 py-3.5">Players</th>
                  <th className="px-6 py-3.5">Slot Status</th>
                  <th className="px-6 py-3.5">Payment Status</th>
                  <th className="px-6 py-3.5">Teammates</th>
                  <th className="px-6 py-3.5">Payment Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lobby.teams.map((team, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                      #{team.slotNumber}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {team.teamName}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {team.noOfPlayers}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          team.slotStatus === "BOOKED"
                            ? "bg-emerald-50 text-emerald-700"
                            : team.slotStatus === "PROCCESSING"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {team.slotStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          team.paymentStatus === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {team.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {team.teammates.length > 0
                        ? team.teammates.join(", ")
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                      {team.paymentProoFileURL ? team.paymentProoFileURL : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-8 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Edit Lobby Details
              </h2>
              <button
                type="button"
                onClick={handleCloseEditModal}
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
              Update the lobby configuration below.
            </p>

            {editError && (
              <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {editError}
              </div>
            )}

            <form onSubmit={saveDetails} className="mt-4 space-y-4">
              <Input
                id="edit-lobby-name"
                label="Lobby Name"
                required
                value={editName}
                onChange={setEditName}
                colors={{ focus: "#2563eb" }}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-lobby-mode"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Lobby Mode
                  </label>
                  <select
                    id="edit-lobby-mode"
                    value={editLobbyMode}
                    onChange={(e) =>
                      setEditLobbyMode(e.target.value as LobbyMode)
                    }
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
                    htmlFor="edit-game-mode"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Game Mode
                  </label>
                  <select
                    id="edit-game-mode"
                    value={editGameMode}
                    onChange={(e) =>
                      setEditGameMode(e.target.value as GameMode)
                    }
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
                  id="edit-entry-fee"
                  label="Entry Fee"
                  type="number"
                  inputMode="decimal"
                  required
                  value={editEntryFee}
                  onChange={setEditEntryFee}
                  colors={{ focus: "#2563eb" }}
                />

                <Input
                  id="edit-matches"
                  label="No. of Matches"
                  type="number"
                  inputMode="numeric"
                  required
                  value={editMatches}
                  onChange={setEditMatches}
                  colors={{ focus: "#2563eb" }}
                />

                <Input
                  id="edit-slots"
                  label="No. of Slots"
                  type="number"
                  inputMode="numeric"
                  required
                  value={editSlots}
                  onChange={setEditSlots}
                  colors={{ focus: "#2563eb" }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  id="edit-idp-time"
                  label="IDP Time"
                  type="time"
                  value={editIdpTime}
                  onChange={setEditIdpTime}
                  colors={{ focus: "#2563eb" }}
                />

                <Input
                  id="edit-start-time"
                  label="Start Time"
                  type="time"
                  value={editStartTime}
                  onChange={setEditStartTime}
                  colors={{ focus: "#2563eb" }}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDetails}
                  className="cursor-pointer rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingDetails ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
