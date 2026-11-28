"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/originkit/Inputs/input";
import type { LobbyMode, LobbyPublic, TeamEntry } from "@/lib/backend";

function playersForMode(mode: LobbyMode): number {
  switch (mode) {
    case "solo":
      return 1;
    case "duo":
      return 2;
    case "trio":
      return 3;
    case "squad":
    default:
      return 4;
  }
}

export function PublicJoinLobbySection({ lobbyId }: { lobbyId: string }) {
  const [lobby, setLobby] = useState<LobbyPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [teamName, setTeamName] = useState("");
  const [teammates, setTeammates] = useState<string[]>([]);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [registeredTeam, setRegisteredTeam] = useState<TeamEntry | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchLobby() {
      try {
        const res = await fetch(`/api/public/lobbies/${lobbyId}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data.lobby) {
          setLoadError(data.error ?? "Lobby not found");
          return;
        }

        const loaded: LobbyPublic = data.lobby;
        setLobby(loaded);
        const count = playersForMode(loaded.lobbyMode);
        setTeammates(Array.from({ length: count }, () => ""));
      } catch {
        if (active) setLoadError("Unable to load lobby details.");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (lobbyId) {
      fetchLobby();
    }

    return () => {
      active = false;
    };
  }, [lobbyId]);

  useEffect(() => {
    return () => {
      if (receiptPreview) {
        URL.revokeObjectURL(receiptPreview);
      }
    };
  }, [receiptPreview]);

  function handleFileChange(file: File | null) {
    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
    }
    if (!file) {
      setReceiptFile(null);
      setReceiptPreview(null);
      return;
    }
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!lobby) return;
    setSubmitError(null);

    const trimmedTeam = teamName.trim();
    if (!trimmedTeam) {
      setSubmitError("Team name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("teamName", trimmedTeam);
      formData.append(
        "teammates",
        JSON.stringify(
          teammates.map((m, idx) => m.trim() || `Player ${idx + 1}`)
        )
      );
      if (receiptFile) {
        formData.append("file", receiptFile);
      }

      const res = await fetch(`/api/public/lobbies/${lobby.id}/register`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.team) {
        setSubmitError(data.error ?? "Failed to register team.");
        return;
      }

      setRegisteredTeam(data.team);
      setLobby((prev) =>
        prev ? { ...prev, teams: [...prev.teams, data.team] } : prev
      );
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <div
          role="status"
          aria-label="Loading lobby"
          className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-blue-600"
        />
      </div>
    );
  }

  if (loadError || !lobby) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-900">
            {loadError ?? "Lobby not found"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Please check the registration link with your host.
          </p>
        </div>
      </div>
    );
  }

  const remainingSlots = Math.max(0, lobby.noOfSlots - lobby.teams.length);
  const gameModeLabel =
    lobby.gameMode === "CS_MODE" ? "CS Mode" : "Battle Royal";

  return (
    <div className="mx-auto w-full max-w-xl space-y-5">
      {/* Brand Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <Image
            src="/logo.png"
            alt="OS"
            width={32}
            height={32}
            className="object-contain"
            style={{ width: "auto", height: "28px" }}
            priority
          />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">Team Registration</p>
          <p className="text-xs text-slate-500">
            Fill in your team details below
          </p>
        </div>
      </div>

      {/* Lobby Details Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {lobby.name}
          </h1>
          <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
            {lobby.lobbyMode}
          </span>
          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
            {gameModeLabel}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <dt className="text-[11px] font-medium text-slate-500">
              Entry Fee
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {lobby.entryFee}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <dt className="text-[11px] font-medium text-slate-500">Matches</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {lobby.noOfMatches}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <dt className="text-[11px] font-medium text-slate-500">
              Slots Left
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {remainingSlots} / {lobby.noOfSlots}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <dt className="text-[11px] font-medium text-slate-500">IDP Time</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {lobby.idpTime || "—"}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <dt className="text-[11px] font-medium text-slate-500">
              Start Time
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {lobby.startTime || "—"}
            </dd>
          </div>
        </dl>

        {lobby.pricePoolDistribution.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-700">Prize Pool</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {lobby.pricePoolDistribution.map((entry, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-slate-700">
                    #{entry.position}
                  </span>
                  <span className="font-bold text-blue-600">{entry.price}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Registration Form or Confirmation */}
      {registeredTeam ? (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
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
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Registration Submitted!
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">
              {registeredTeam.teamName}
            </span>{" "}
            has been assigned{" "}
            <span className="font-semibold text-blue-600">
              Slot #{registeredTeam.slotNumber}
            </span>
            .
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Status:{" "}
            <span className="font-semibold text-orange-600">
              {registeredTeam.slotStatus}
            </span>{" "}
            — The host will verify your payment receipt shortly.
          </p>
        </div>
      ) : remainingSlots === 0 ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs">
          <p className="text-base font-semibold text-slate-900">
            Lobby is Full
          </p>
          <p className="mt-1 text-xs text-slate-500">
            All {lobby.noOfSlots} slots have been taken.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Register Your Team
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Enter your team name, player names, and upload your payment receipt.
          </p>

          {submitError && (
            <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <Input
              id="public-team-name"
              label="Team Name"
              required
              value={teamName}
              onChange={setTeamName}
              colors={{ focus: "#2563eb" }}
            />

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <p className="text-xs font-semibold text-slate-700">
                Player Names
              </p>
              <p className="text-[11px] text-slate-500">
                Leave blank to use defaults (Player 1, Player 2, ...).
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {teammates.map((member, idx) => (
                  <input
                    key={idx}
                    type="text"
                    placeholder={`Player ${idx + 1}`}
                    value={member}
                    onChange={(e) =>
                      setTeammates((prev) =>
                        prev.map((m, i) => (i === idx ? e.target.value : m))
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600"
                  />
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="public-payment-proof"
                className="block text-xs font-medium text-slate-600"
              >
                Payment Receipt Image
              </label>
              {receiptPreview ? (
                <div className="mt-1.5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={receiptPreview}
                      alt="Receipt preview"
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <p className="truncate text-xs font-medium text-slate-800">
                      {receiptFile?.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFileChange(null)}
                    className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="public-payment-proof"
                  className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-blue-400 hover:bg-blue-50/40"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 text-slate-400"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" x2="12" y1="3" y2="15" />
                  </svg>
                  <span>Upload payment receipt image</span>
                  <input
                    id="public-payment-proof"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    onChange={(e) =>
                      handleFileChange(e.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Registration"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
