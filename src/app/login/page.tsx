"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { btn, card, input } from "@/lib/ui";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));

    if (mode === "signup") {
      const { error } = await authClient.signUp.email({ email, password, name: String(f.get("name")) });
      setBusy(false);
      if (error) return setError(error.message ?? "Could not create the account.");
      return router.push("/onboarding");
    }

    const { error } = await authClient.signIn.email({ email, password });
    if (error) {
      setBusy(false);
      return setError(error.message ?? "Wrong email or password.");
    }
    const { data: orgs } = await authClient.organization.list();
    if (orgs?.length) {
      await authClient.organization.setActive({ organizationId: orgs[0].id });
      router.push("/dashboard");
    } else {
      router.push("/onboarding");
    }
  }

  return (
    <main className="mx-auto mt-24 max-w-sm px-4">
      <h1 className="mb-1 text-2xl font-semibold">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
      <p className="mb-6 text-sm text-stone-500">Manage students, attendance, results and fees in one place.</p>
      <form onSubmit={onSubmit} className={`${card} space-y-3`}>
        {mode === "signup" && <input name="name" placeholder="Your full name" required className={input} />}
        <input name="email" type="email" placeholder="Email" required className={input} />
        <input name="password" type="password" placeholder="Password (8+ characters)" minLength={8} required className={input} />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className={`${btn} w-full`}>
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
      <button className="mt-4 text-sm underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
        {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
      <p className="mt-6 text-sm text-stone-500">Student or parent? <a className="underline" href="/portal/login">Open the portal</a></p>
    </main>
  );
}
