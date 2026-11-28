import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/backend";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const res = await fetch(`${getBackendUrl()}/api/organizer-signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "Organizer sign up failed" },
        { status: res.status }
      );
    }

    const response = NextResponse.json({ user: data.user }, { status: 201 });
    response.cookies.set("auth_token", data.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach os-be server";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
