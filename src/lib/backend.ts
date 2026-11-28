export interface HelloResponse {
  message: string;
}

export type UserRole = "superadmin" | "organizer" | "host" | "player";

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  organizationId?: string | null;
}

export interface OrganizationPublic {
  id: string;
  name: string;
  logoURL?: string | null;
  instagram?: string | null;
}

export type LobbyMode = "solo" | "duo" | "trio" | "squad";
export type GameMode = "BATTEL_ROYAL" | "CS_MODE";
export type SlotStatus = "OPEN" | "PROCCESSING" | "BOOKED";
export type PaymentStatus = "PENDING" | "COMPLETED";

export interface PrizePoolEntry {
  position: number;
  price: number;
}

export interface TeamEntry {
  teamName: string;
  slotNumber: number;
  noOfPlayers: number;
  slotStatus: SlotStatus;
  paymentStatus: PaymentStatus;
  paymentProoFileURL?: string | null;
  teammates: string[];
}

export interface LobbyPublic {
  id: string;
  name: string;
  lobbyMode: LobbyMode;
  gameMode: GameMode;
  entryFee: number;
  noOfMatches: number;
  noOfSlots: number;
  startTime: string;
  idpTime: string;
  pricePoolDistribution: PrizePoolEntry[];
  teams: TeamEntry[];
}

export interface AuthResponse {
  token: string;
  user: UserPublic;
}

export interface BackendResult {
  ok: boolean;
  data?: HelloResponse;
  error?: string;
  endpoint: string;
}

export function getBackendUrl(): string {
  return (process.env.BACKEND_URI ?? "http://localhost:3000").replace(/\/+$/, "");
}

export async function fetchHello(): Promise<BackendResult> {
  const endpoint = `${getBackendUrl()}/hello`;

  try {
    const res = await fetch(endpoint, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `os-be responded with HTTP ${res.status}`,
        endpoint,
      };
    }

    const data = (await res.json()) as HelloResponse;
    return {
      ok: true,
      data,
      endpoint,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach os-be server";
    return {
      ok: false,
      error: message,
      endpoint,
    };
  }
}
