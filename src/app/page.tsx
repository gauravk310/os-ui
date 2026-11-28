import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HostsSection } from "@/components/HostsSection";

async function ProtectedHosts() {
  const cookieStore = await cookies();
  if (!cookieStore.get("auth_token")?.value) {
    redirect("/login");
  }
  return <HostsSection />;
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-slate-50 px-6 py-10 font-sans">
      <Suspense fallback={null}>
        <ProtectedHosts />
      </Suspense>
    </main>
  );
}
