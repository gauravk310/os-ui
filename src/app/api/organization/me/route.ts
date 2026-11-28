import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/backend";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const res = await fetch(`${getBackendUrl()}/api/organization/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "Failed to fetch organization" },
        { status: res.status }
      );
    }

    return NextResponse.json({ organization: data }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach os-be server";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
