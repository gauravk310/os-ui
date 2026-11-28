"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { Input } from "@/components/originkit/Inputs/input";
import type {
  LobbyMode,
  LobbyPublic,
  PrizePoolEntry,
  SlotStatus,
  TeamEntry,
} from "@/lib/backend";
import { formatGameMode } from "@/components/LobbySection";

function defaultPlayersForMode(mode: LobbyMode): number {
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
  const [editStartTime, setEditStartTime] = useState("");
  const [editIdpTime, setEditIdpTime] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [noOfPlayers, setNoOfPlayers] = useState("4");
  const [slotNumber, setSlotNumber] = useState("1");
  const [teammates, setTeammates] = useState<string[]>(["", "", "", ""]);
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState<string | null>(
    null
  );
  const [savingTeam, setSavingTeam] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teammatesModalTeam, setTeammatesModalTeam] =
    useState<TeamEntry | null>(null);
  const [teamNameDraft, setTeamNameDraft] = useState("");
  const [teammatesDraft, setTeammatesDraft] = useState<string[]>([]);
  const [savingTeammates, setSavingTeammates] = useState(false);
  const [teammatesError, setTeammatesError] = useState<string | null>(null);
  const [rowActionTeam, setRowActionTeam] = useState<TeamEntry | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [receiptModal, setReceiptModal] = useState<{
    teamName: string;
    slotNumber: number;
    slotStatus: SlotStatus;
    url: string | null;
    loading: boolean;
    error: string | null;
  } | null>(null);
  const [confirmingBooking, setConfirmingBooking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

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
    setEditStartTime(lobby.startTime || "");
    setEditIdpTime(lobby.idpTime || "");
    setEditModalOpen(true);
  }

  async function handleCloseEditModal() {
    if (lobby) {
      const hasChanges =
        editName !== lobby.name ||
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

  function openTeamModal() {
    if (!lobby) return;
    const defaultCount = defaultPlayersForMode(lobby.lobbyMode);
    const takenSlots = new Set(lobby.teams.map((t) => t.slotNumber));
    const firstAvailable =
      Array.from({ length: lobby.noOfSlots }, (_, i) => i + 1).find(
        (slot) => !takenSlots.has(slot)
      ) ?? 1;

    setTeamError(null);
    setTeamName("");
    setNoOfPlayers(String(defaultCount));
    setSlotNumber(String(firstAvailable));
    setTeammates(Array.from({ length: defaultCount }, () => ""));
    if (paymentProofPreview) {
      URL.revokeObjectURL(paymentProofPreview);
    }
    setPaymentProofFile(null);
    setPaymentProofPreview(null);
    setTeamModalOpen(true);
  }

  function closeTeamModal() {
    if (paymentProofPreview) {
      URL.revokeObjectURL(paymentProofPreview);
    }
    setPaymentProofFile(null);
    setPaymentProofPreview(null);
    setTeamModalOpen(false);
  }

  function handleProofFileChange(file: File | null) {
    if (paymentProofPreview) {
      URL.revokeObjectURL(paymentProofPreview);
    }
    if (!file) {
      setPaymentProofFile(null);
      setPaymentProofPreview(null);
      return;
    }
    setPaymentProofFile(file);
    setPaymentProofPreview(URL.createObjectURL(file));
  }

  async function handleCopyJoinLink() {
    if (!lobby || typeof window === "undefined") return;
    const url = `${window.location.origin}/join/${lobby.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  async function handleViewProof(team: TeamEntry) {
    const storedPath = team.paymentProofFileURL;
    if (!storedPath) {
      setReceiptModal({
        teamName: team.teamName,
        slotNumber: team.slotNumber,
        slotStatus: team.slotStatus,
        url: null,
        loading: false,
        error: "No payment proof uploaded yet.",
      });
      return;
    }

    setReceiptModal({
      teamName: team.teamName,
      slotNumber: team.slotNumber,
      slotStatus: team.slotStatus,
      url: null,
      loading: true,
      error: null,
    });

    try {
      let imageUrl = storedPath;
      if (!/^https?:\/\//i.test(storedPath)) {
        const res = await fetch(
          `/api/images/signed-url?path=${encodeURIComponent(storedPath)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok || !data.url) {
          setReceiptModal({
            teamName: team.teamName,
            slotNumber: team.slotNumber,
            slotStatus: team.slotStatus,
            url: null,
            loading: false,
            error: data.error ?? "Failed to generate signed image URL.",
          });
          return;
        }
        imageUrl = data.url;
      }

      setReceiptModal({
        teamName: team.teamName,
        slotNumber: team.slotNumber,
        slotStatus: team.slotStatus,
        url: imageUrl,
        loading: false,
        error: null,
      });
    } catch {
      setReceiptModal({
        teamName: team.teamName,
        slotNumber: team.slotNumber,
        slotStatus: team.slotStatus,
        url: null,
        loading: false,
        error: "Failed to load payment receipt.",
      });
    }
  }

  async function handleConfirmBooking(slotNum: number) {
    if (!lobby) return;
    setConfirmingBooking(true);
    const updatedTeams = lobby.teams.map((t) =>
      t.slotNumber === slotNum ? { ...t, slotStatus: "BOOKED" as const } : t
    );

    try {
      const res = await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teams: updatedTeams }),
      });
      const data = await res.json();
      if (res.ok && data.lobby) {
        setLobby(data.lobby);
        setReceiptModal(null);
      }
    } finally {
      setConfirmingBooking(false);
    }
  }

  function startLongPress(team: TeamEntry) {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      setRowActionTeam(team);
    }, 450);
  }

  function cancelLongPress() {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function openTeammatesModal(team: TeamEntry) {
    const count = Math.max(team.teammates.length, team.noOfPlayers || 0);
    setTeamNameDraft(team.teamName);
    setTeammatesDraft(
      Array.from(
        { length: count },
        (_, idx) => team.teammates[idx] ?? `Player ${idx + 1}`
      )
    );
    setTeammatesError(null);
    setTeammatesModalTeam(team);
  }

  async function handleSaveTeammates(e: FormEvent) {
    e.preventDefault();
    if (!lobby || !teammatesModalTeam) return;
    setTeammatesError(null);
    setSavingTeammates(true);

    const updatedTeamName =
      teamNameDraft.trim() || teammatesModalTeam.teamName;
    const updatedNames = teammatesDraft.map(
      (name, idx) => name.trim() || `Player ${idx + 1}`
    );

    const updatedTeams = lobby.teams.map((t) =>
      t.slotNumber === teammatesModalTeam.slotNumber
        ? { ...t, teamName: updatedTeamName, teammates: updatedNames }
        : t
    );

    try {
      const res = await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teams: updatedTeams }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTeammatesError(data.error ?? "Failed to update teammates");
        return;
      }

      setLobby(data.lobby);
      setTeammatesModalTeam(null);
    } catch {
      setTeammatesError("Network error. Please try again.");
    } finally {
      setSavingTeammates(false);
    }
  }

  async function handleRemoveTeam(team: TeamEntry) {
    if (!lobby) return;

    const result = await Swal.fire({
      icon: "warning",
      title: "Remove team?",
      text: `Remove ${team.teamName} from Slot #${team.slotNumber}?`,
      showCancelButton: true,
      confirmButtonText: "Yes, remove",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    const updatedTeams = lobby.teams.filter(
      (t) => t.slotNumber !== team.slotNumber
    );

    try {
      const res = await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teams: updatedTeams }),
      });
      const data = await res.json();
      if (!res.ok) {
        await Swal.fire({
          icon: "error",
          title: "Error",
          text: data.error ?? "Failed to remove team",
        });
        return;
      }

      setLobby(data.lobby);
      await Swal.fire({
        icon: "success",
        title: "Team removed",
        text: `Slot #${team.slotNumber} is now open.`,
        confirmButtonText: "OK",
        confirmButtonColor: "#2563eb",
      });
    } catch {
      await Swal.fire({
        icon: "error",
        title: "Network error",
        text: "Failed to remove team. Please try again.",
      });
    }
  }

  async function handleAddTeam(e: FormEvent) {
    e.preventDefault();
    if (!lobby) return;
    setTeamError(null);

    const trimmedName = teamName.trim();
    const parsedPlayers = Number(noOfPlayers);
    const parsedSlot = Number(slotNumber);

    if (!trimmedName) {
      setTeamError("Team name is required.");
      return;
    }
    if (!Number.isInteger(parsedPlayers) || parsedPlayers < 1) {
      setTeamError("Number of players must be at least 1.");
      return;
    }
    if (
      !Number.isInteger(parsedSlot) ||
      parsedSlot < 1 ||
      parsedSlot > lobby.noOfSlots
    ) {
      setTeamError(`Slot number must be between 1 and ${lobby.noOfSlots}.`);
      return;
    }
    if (lobby.teams.some((t) => t.slotNumber === parsedSlot)) {
      setTeamError(`Slot #${parsedSlot} is already booked.`);
      return;
    }

    const resolvedTeammates = Array.from(
      { length: parsedPlayers },
      (_, idx) => teammates[idx]?.trim() || `Player ${idx + 1}`
    );

    setSavingTeam(true);
    try {
      let uploadedPath: string | undefined;
      if (paymentProofFile) {
        const formData = new FormData();
        formData.append("file", paymentProofFile);

        const uploadRes = await fetch("/api/images/upload", {
          method: "POST",
          body: formData,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok || !uploadData.path) {
          setTeamError(uploadData.error ?? "Failed to upload payment proof");
          return;
        }
        uploadedPath = uploadData.path;
      }

      const newTeam: TeamEntry = {
        teamName: trimmedName,
        slotNumber: parsedSlot,
        noOfPlayers: parsedPlayers,
        slotStatus: "BOOKED",
        ...(uploadedPath ? { paymentProofFileURL: uploadedPath } : {}),
        teammates: resolvedTeammates,
      };

      const updatedTeams = [...lobby.teams, newTeam].sort(
        (a, b) => a.slotNumber - b.slotNumber
      );

      const res = await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teams: updatedTeams }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTeamError(data.error ?? "Failed to add team");
        return;
      }

      setLobby(data.lobby);
      closeTeamModal();
      await Swal.fire({
        icon: "success",
        title: "Team added!",
        text: `${trimmedName} booked in Slot #${parsedSlot}.`,
        confirmButtonText: "OK",
        confirmButtonColor: "#2563eb",
      });
    } catch {
      setTeamError("Network error. Please try again.");
    } finally {
      setSavingTeam(false);
    }
  }

  const openEditRef = useRef(openEditModal);
  const openTeamRef = useRef(openTeamModal);
  useEffect(() => {
    openEditRef.current = openEditModal;
    openTeamRef.current = openTeamModal;
  });

  useEffect(() => {
    const onEdit = () => openEditRef.current();
    const onAddTeam = () => openTeamRef.current();
    window.addEventListener("open-edit-lobby", onEdit);
    window.addEventListener("open-add-team", onAddTeam);
    return () => {
      window.removeEventListener("open-edit-lobby", onEdit);
      window.removeEventListener("open-add-team", onAddTeam);
    };
  }, []);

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
            className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 md:inline-flex"
          >
            ← Back to Lobbies
          </Link>
          <div className="flex flex-wrap items-center gap-2.5 md:mt-2">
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
            className="hidden cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 md:inline-flex"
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

        {/* Public Registration Link */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Player Registration Link
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Share this link with players so they can fill their team details and
            upload their payment receipt.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <code className="flex-1 truncate rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
              {typeof window !== "undefined"
                ? `${window.location.origin}/join/${lobby.id}`
                : `/join/${lobby.id}`}
            </code>
            <button
              type="button"
              onClick={handleCopyJoinLink}
              className="cursor-pointer rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              {copiedLink ? "Copied!" : "Copy Link"}
            </button>
          </div>
        </div>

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
      <div className="-mx-4 border-y border-slate-200 bg-white shadow-sm sm:-mx-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Teams</h2>
            <p className="text-xs text-slate-500">
              Registered teams, slot status, and teammates.
            </p>
          </div>
          <button
            type="button"
            onClick={openTeamModal}
            disabled={lobby.teams.length >= lobby.noOfSlots}
            className="hidden cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex"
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
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            Add Team
          </button>
        </div>

        {lobby.noOfSlots <= 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No slots yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Configure the number of slots in lobby details.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
                  <th className="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-3.5">
                    Slot No.
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-3.5">
                    Team
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-3.5">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Array.from({ length: lobby.noOfSlots }, (_, i) => i + 1).map(
                  (slotNum) => {
                    const team = lobby.teams.find(
                      (t) => t.slotNumber === slotNum
                    );
                    return (
                      <tr
                        key={slotNum}
                        onTouchStart={() => team && startLongPress(team)}
                        onTouchEnd={cancelLongPress}
                        onTouchMove={cancelLongPress}
                        onTouchCancel={cancelLongPress}
                        onMouseDown={() => team && startLongPress(team)}
                        onMouseUp={cancelLongPress}
                        onMouseLeave={cancelLongPress}
                        onContextMenu={(e) => {
                          if (team) {
                            e.preventDefault();
                            setRowActionTeam(team);
                          }
                        }}
                        className={`hover:bg-slate-50/70 ${
                          team ? "select-none cursor-pointer" : ""
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 sm:px-6 sm:py-4">
                          #{slotNum}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 sm:px-6 sm:py-4">
                          {team ? (
                            team.teamName
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-4">
                          {team ? (
                            <button
                              type="button"
                              onTouchStart={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => handleViewProof(team)}
                              className={`inline-flex cursor-pointer items-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs ${
                                team.slotStatus === "BOOKED"
                                  ? "border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600"
                                  : team.slotStatus === "PROCCESSING"
                                    ? "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                                    : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                              }`}
                            >
                              {team.slotStatus}
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6">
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

              <div className="grid grid-cols-2 gap-3">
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

      {teamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-slate-900">
                  Add Team
                </h2>
                <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  Slot #{slotNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={closeTeamModal}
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
              Slot status will be saved as{" "}
              <span className="font-semibold text-emerald-700">BOOKED</span>.
            </p>

            {teamError && (
              <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {teamError}
              </div>
            )}

            <form onSubmit={handleAddTeam} className="mt-4 space-y-4">
              <Input
                id="team-name"
                label="Team Name"
                required
                value={teamName}
                onChange={setTeamName}
                colors={{ focus: "#2563eb" }}
              />

              {teammates.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Teammates (Optional)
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
                            prev.map((m, i) =>
                              i === idx ? e.target.value : m
                            )
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600"
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="team-payment-proof"
                  className="block text-xs font-medium text-slate-600"
                >
                  Payment Proof Image (Optional)
                </label>
                {paymentProofPreview ? (
                  <div className="mt-1.5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={paymentProofPreview}
                        alt="Payment proof preview"
                        className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-800">
                          {paymentProofFile?.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Will upload to Cloudinary on save
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleProofFileChange(null)}
                      className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="team-payment-proof"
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
                    <span>Upload image (optional — can be uploaded later)</span>
                    <input
                      id="team-payment-proof"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={(e) =>
                        handleProofFileChange(e.target.files?.[0] ?? null)
                      }
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeTeamModal}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTeam}
                  className="cursor-pointer rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingTeam ? "Adding..." : "Add Team"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {teammatesModalTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {teammatesModalTeam.teamName}
                </h2>
                <p className="text-xs text-slate-500">
                  Slot #{teammatesModalTeam.slotNumber} &bull;{" "}
                  {teammatesModalTeam.noOfPlayers}{" "}
                  {teammatesModalTeam.noOfPlayers === 1 ? "Player" : "Players"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeammatesModalTeam(null)}
                aria-label="Close teammates modal"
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

            {teammatesError && (
              <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {teammatesError}
              </div>
            )}

            {teammatesDraft.length === 0 && !teamNameDraft ? (
              <p className="mt-4 text-sm text-slate-500">
                No teammates listed.
              </p>
            ) : (
              <form onSubmit={handleSaveTeammates} className="mt-4 space-y-2.5">
                <div>
                  <label
                    htmlFor="edit-team-name-inline"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Team Name
                  </label>
                  <input
                    id="edit-team-name-inline"
                    type="text"
                    required
                    value={teamNameDraft}
                    placeholder="Team Name"
                    onChange={(e) => setTeamNameDraft(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none transition-colors focus:border-blue-500 focus:bg-white"
                  />
                </div>

                {teammatesDraft.length > 0 && (
                  <p className="pt-1 text-xs font-medium text-slate-600">
                    Teammates
                  </p>
                )}

                {teammatesDraft.map((member, idx) => (
                  <div key={idx} className="relative flex items-center">
                    <input
                      type="text"
                      value={member}
                      placeholder={`Player ${idx + 1}`}
                      onChange={(e) =>
                        setTeammatesDraft((prev) =>
                          prev.map((m, i) => (i === idx ? e.target.value : m))
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-10 pl-3.5 text-sm font-medium text-slate-900 outline-none transition-colors focus:border-blue-500 focus:bg-white"
                    />
                    <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
                      #{idx + 1}
                    </span>
                  </div>
                ))}

                <div className="flex items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setTeammatesModalTeam(null)}
                    className="cursor-pointer rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-purple-700"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={
                      savingTeammates ||
                      (teamNameDraft === teammatesModalTeam.teamName &&
                        !teammatesDraft.some(
                          (val, idx) =>
                            val !== (teammatesModalTeam.teammates[idx] ?? "")
                        ))
                    }
                    className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingTeammates ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {rowActionTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
          <div className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-slate-900">
                  {rowActionTeam.teamName}
                </h2>
                <p className="text-xs text-slate-500">
                  Slot #{rowActionTeam.slotNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRowActionTeam(null)}
                aria-label="Close actions modal"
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

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = rowActionTeam;
                  setRowActionTeam(null);
                  openTeammatesModal(target);
                }}
                className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = rowActionTeam;
                  setRowActionTeam(null);
                  handleRemoveTeam(target);
                }}
                className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {receiptModal.teamName}
                </h2>
                <p className="text-xs text-slate-500">Payment Receipt</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                aria-label="Close receipt modal"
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

            <div className="mt-4">
              {receiptModal.loading ? (
                <div className="flex h-48 items-center justify-center rounded-xl border border-slate-100 bg-slate-50">
                  <div
                    role="status"
                    aria-label="Loading receipt"
                    className="h-7 w-7 animate-spin rounded-full border-3 border-slate-200 border-t-blue-600"
                  />
                </div>
              ) : receiptModal.error ? (
                <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {receiptModal.error}
                </div>
              ) : receiptModal.url ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptModal.url}
                    alt={`${receiptModal.teamName} payment receipt`}
                    className="max-h-[60dvh] w-full object-contain"
                  />
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              {receiptModal.slotStatus !== "BOOKED" && (
                <button
                  type="button"
                  disabled={confirmingBooking}
                  onClick={() => handleConfirmBooking(receiptModal.slotNumber)}
                  className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50"
                >
                  {confirmingBooking ? "Confirming..." : "Mark Booked"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="cursor-pointer rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-purple-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
