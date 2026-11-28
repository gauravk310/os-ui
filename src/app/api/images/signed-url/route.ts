import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/backend";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const path = request.nextUrl.searchParams.get("path")?.trim() ?? "";
  if (!path) {
    return NextResponse.json(
      { error: "Query parameter 'path' is required" },
      { status: 400 }
    );
  }

  try {
    const url = new URL(`${getBackendUrl()}/api/images/signed-url`);
    url.searchParams.set("path", path);
    const expiresIn = request.nextUrl.searchParams.get("expires_in");
    if (expiresIn) {
      url.searchParams.set("expires_in", expiresIn);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "Failed to generate signed URL" },
        { status: res.status }
      );
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach os-be server";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
