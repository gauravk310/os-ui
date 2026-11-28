import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { HostsSection } from "@/components/HostsSection";

export default async function Home() {
  const cookieStore = await cookies();
  if (!cookieStore.get("auth_token")?.value) {
    redirect("/login");
  }

  return (
    <main className="flex flex-1 flex-col bg-slate-50 px-6 py-10 font-sans">
      <HostsSection />
    </main>
  );
}
