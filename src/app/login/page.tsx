"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { BRAND } from "@/lib/brand";
import { btn, input, label } from "@/lib/ui";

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
    <div className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <aside className="hidden flex-col justify-between bg-navy-900 p-12 text-white md:flex">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-teal-500 text-lg font-bold text-navy-950">S</span>
          <span className="text-lg font-semibold" style={{ fontFamily: "var(--font-display)" }}>{BRAND}</span>
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">Run admissions, attendance, results and fees from one place.</h1>
          <p className="mt-4 max-w-md text-navy-100">Students and parents get their own portal for results, attendance and fee balances.</p>
        </div>
        <p className="text-sm text-slate-400">Every school&apos;s data is kept separate and private.</p>
      </aside>
      <main className="grid place-items-center p-6">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">{mode === "signin" ? "Sign in" : "Create your account"}</h2>
          <p className="mb-6 mt-1 text-sm text-slate-600">
            {mode === "signin" ? "Staff sign in here." : "You'll set up your school next, or ask your administrator to add you."}
          </p>
          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "signup" && (
              <div><label className={label}>Full name</label><input name="name" required className={input} /></div>
            )}
            <div><label className={label}>Email</label><input name="email" type="email" required className={input} /></div>
            <div><label className={label}>Password</label><input name="password" type="password" minLength={8} required className={input} placeholder="At least 8 characters" /></div>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button disabled={busy} className={`${btn} w-full`}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
          <button className="mt-4 text-sm text-teal-700 hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
            {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
          </button>
          <p className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-600">
            Student or parent? <a className="font-medium text-teal-700 hover:underline" href="/portal/login">Open the portal</a>
          </p>
        </div>
      </main>
    </div>
  );
}
