import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LobbySection } from "@/components/LobbySection";

async function ProtectedLobby() {
  const cookieStore = await cookies();
  if (!cookieStore.get("auth_token")?.value) {
    redirect("/login");
  }
  return <LobbySection />;
}

export default function LobbyPage() {
  return (
    <main className="flex flex-1 flex-col bg-slate-50 px-4 py-5 font-sans sm:px-8 sm:py-6">
      <Suspense fallback={null}>
        <ProtectedLobby />
      </Suspense>
    </main>
  );
}
