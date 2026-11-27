import { NextResponse } from "next/server";
import { fetchHello } from "@/lib/backend";

export async function GET() {
  const result = await fetchHello();

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, endpoint: result.endpoint },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ...result.data,
    endpoint: result.endpoint,
  });
}
