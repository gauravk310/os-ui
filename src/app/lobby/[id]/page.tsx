import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LobbyDetailSection } from "@/components/LobbyDetailSection";

async function ProtectedLobbyDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const cookieStore = await cookies();
  if (!cookieStore.get("auth_token")?.value) {
    redirect("/login");
  }
  const { id } = await params;
  return <LobbyDetailSection lobbyId={id} />;
}

export default function LobbyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="flex flex-1 flex-col bg-slate-50 px-6 py-6 font-sans sm:px-8">
      <Suspense fallback={null}>
        <ProtectedLobbyDetail params={params} />
      </Suspense>
    </main>
  );
}
