"use client";

import { useState } from "react";
import type { BackendResult } from "@/lib/backend";

interface BackendConnectionProps {
  initialResult: BackendResult;
}

export function BackendConnection({ initialResult }: BackendConnectionProps) {
  const [result, setResult] = useState<BackendResult>(initialResult);
  const [loading, setLoading] = useState(false);

  async function handlePing() {
    setLoading(true);
    try {
      const res = await fetch("/api/hello", { cache: "no-store" });
      const body = await res.json();

      if (!res.ok) {
        setResult({
          ok: false,
          error: body.error ?? `HTTP ${res.status}`,
          endpoint: body.endpoint ?? initialResult.endpoint,
        });
      } else {
        setResult({
          ok: true,
          data: { message: body.message },
          endpoint: body.endpoint ?? initialResult.endpoint,
        });
      }
    } catch (err) {
      setResult({
        ok: false,
        error: err instanceof Error ? err.message : "Request failed",
        endpoint: initialResult.endpoint,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-black/[.08] bg-white p-6 shadow-sm dark:border-white/[.145] dark:bg-zinc-950">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              result.ok ? "bg-emerald-500" : "bg-rose-500"
            }`}
          />
          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {result.ok ? "Connected to os-be" : "Disconnected"}
          </span>
        </div>
        <button
          type="button"
          onClick={handlePing}
          disabled={loading}
          className="rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {loading ? "Pinging..." : "Ping /hello"}
        </button>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        <div className="text-zinc-500 dark:text-zinc-400">
          Endpoint:{" "}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-xs text-zinc-800 dark:bg-white/[.08] dark:text-zinc-200">
            {result.endpoint}
          </code>
        </div>

        {result.ok && result.data ? (
          <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-900 dark:text-emerald-200">
            <span className="font-medium">Response:</span>{" "}
            <code className="font-mono">{result.data.message}</code>
          </div>
        ) : (
          <div className="rounded-xl bg-rose-500/10 p-3 text-rose-900 dark:text-rose-200">
            <span className="font-medium">Error:</span>{" "}
            <code className="font-mono">{result.error}</code>
          </div>
        )}
      </div>
    </div>
  );
}
