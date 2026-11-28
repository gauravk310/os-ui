import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/backend";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const res = await fetch(`${getBackendUrl()}/api/public/lobbies/${id}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "Lobby not found" },
        { status: res.status }
      );
    }

    return NextResponse.json({ lobby: data }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach os-be server";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
