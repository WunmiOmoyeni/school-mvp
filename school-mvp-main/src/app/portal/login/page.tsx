"use client";

import { useActionState } from "react";
import { btn, card, input, label } from "@/lib/ui";
import { portalLogin } from "../actions";

export default function PortalLogin() {
  const [state, action, pending] = useActionState(portalLogin, {} as { error?: string });
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <h1 className="mb-1 text-2xl font-bold">Sign in to the portal</h1>
      <p className="mb-6 text-sm text-slate-600">Enter the access code printed on the slip your school gave you.</p>
      <form action={action} className={`${card} space-y-3`}>
        <div>
          <label className={label}>Access code</label>
          <input
            name="code"
            placeholder="XXXXX-XXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            required
            className={`${input} font-mono text-base tracking-widest`}
          />
        </div>
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button disabled={pending} className={`${btn} w-full`}>{pending ? "Checking…" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-sm text-slate-600">Lost your code? Ask the school office for a new one.</p>
    </div>
  );
}
