"use client";

import { useActionState } from "react";
import { btn, card, input } from "@/lib/ui";
import { portalLogin } from "../actions";

export default function PortalLogin() {
  const [state, action, pending] = useActionState(portalLogin, {} as { error?: string });
  return (
    <div className="mt-16">
      <h1 className="mb-1 text-2xl font-semibold">Student and parent portal</h1>
      <p className="mb-6 text-sm text-stone-500">Enter the access code your school gave you.</p>
      <form action={action} className={`${card} space-y-3`}>
        <input
          name="code"
          placeholder="XXXXX-XXXXX"
          autoComplete="off"
          autoCapitalize="characters"
          required
          className={`${input} font-mono tracking-widest`}
        />
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button disabled={pending} className={`${btn} w-full`}>{pending ? "Checking…" : "Sign in"}</button>
      </form>
    </div>
  );
}
