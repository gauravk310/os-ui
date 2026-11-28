import { Suspense } from "react";
import { PublicJoinLobbySection } from "@/components/PublicJoinLobbySection";

async function JoinLobbyContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicJoinLobbySection lobbyId={id} />;
}

export default function PublicJoinLobbyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="flex flex-1 flex-col bg-slate-50 px-4 py-6 font-sans sm:px-6 sm:py-8">
      <Suspense fallback={null}>
        <JoinLobbyContent params={params} />
      </Suspense>
    </main>
  );
}
