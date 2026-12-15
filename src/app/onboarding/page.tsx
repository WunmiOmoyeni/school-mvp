"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { btn, btnGhost, card, input } from "@/lib/ui";

export default function OnboardingPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const name = String(new FormData(e.currentTarget).get("name")).trim();
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Math.random().toString(36).slice(2, 6)}`;
    const { error } = await authClient.organization.create({ name, slug });
    if (error) {
      setBusy(false);
      return setError(error.message ?? "Could not create the school.");
    }
    router.push("/dashboard");
  }

  return (
    <main className="mx-auto mt-24 max-w-md px-4">
      <h1 className="mb-1 text-2xl font-bold">Set up your school</h1>
      <p className="mb-6 text-sm text-slate-600">This creates your school workspace. You&apos;ll be its owner and can add staff afterwards.</p>
      <form onSubmit={onSubmit} className={`${card} space-y-3`}>
        <input name="name" placeholder="e.g. Bright Future Academy" required className={input} />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className={`${btn} w-full`}>{busy ? "Creating…" : "Create school"}</button>
      </form>
      <div className={`${card} mt-4`}>
        <p className="mb-3 text-sm text-slate-600">
          Joining a school that already uses this system? Ask your administrator to add your email under Staff, then sign in again.
        </p>
        <button
          className={`${btnGhost} w-full`}
          onClick={async () => {
            await authClient.signOut();
            router.push("/login");
          }}
        >
          Sign out
        </button>
      </div>
    </main>
  );
}
