import { UserAuthCard } from "@/components/UserAuthCard";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-slate-50 px-6 py-16 font-sans">
      <main className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Welcome
          </h1>
          <p className="text-base text-slate-600">
            Sign in or create an account to get started.
          </p>
        </div>
        <UserAuthCard />
      </main>
    </div>
  );
}
