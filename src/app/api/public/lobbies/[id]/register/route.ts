import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/backend";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const incoming = await request.formData();
    const backendForm = new FormData();

    const teamName = incoming.get("teamName");
    if (typeof teamName === "string") {
      backendForm.append("teamName", teamName);
    }

    const teammates = incoming.get("teammates");
    if (typeof teammates === "string") {
      backendForm.append("teammates", teammates);
    }

    const file = incoming.get("file");
    if (file && file instanceof Blob) {
      backendForm.append(
        "file",
        file,
        file instanceof File ? file.name : "receipt"
      );
    }

    const res = await fetch(
      `${getBackendUrl()}/api/public/lobbies/${id}/register`,
      {
        method: "POST",
        body: backendForm,
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "Registration failed" },
        { status: res.status }
      );
    }

    return NextResponse.json({ team: data }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach os-be server";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
