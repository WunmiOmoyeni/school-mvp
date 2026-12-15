"use client";

import { useActionState } from "react";
import { generateCodes } from "@/app/(app)/actions";
import type { CodesState } from "@/lib/slip";
import { btn, card, input } from "@/lib/ui";

export function AccessCodes({ classes }: { classes: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(generateCodes, { slips: [] } as CodesState);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <>
      <form action={action} className={`${card} no-print mb-6 max-w-lg space-y-3`}>
        <select name="classId" required className={input}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="reset" /> Replace codes that already exist (the old ones stop working)
        </label>
        <button disabled={pending} className={btn}>{pending ? "Generating…" : "Generate codes"}</button>
      </form>

      {state.done && state.slips.length === 0 && (
        <p className="text-sm text-stone-600">Everyone in this class already has codes. Tick the box above to issue new ones.</p>
      )}
      {state.slips.length > 0 && (
        <>
          <p className="no-print mb-3 text-sm text-amber-800">
            Print or save this page now. Codes are shown once; only a scrambled copy is stored, so they can&apos;t be looked up later.
          </p>
          <button className={`${btn} no-print mb-4`} onClick={() => window.print()}>Print slips</button>
          <div className="grid gap-3 md:grid-cols-2">
            {state.slips.map((s) => (
              <div key={s.admissionNo} className="break-inside-avoid rounded-md border border-dashed border-stone-400 bg-white p-3 text-sm">
                <p className="font-medium">{s.name}</p>
                <p className="mb-2 text-stone-500">{s.className}, {s.admissionNo}</p>
                {s.studentCode && <p>Student code: <span className="font-mono text-base tracking-widest">{s.studentCode}</span></p>}
                {s.parentCode && <p>Parent code: <span className="font-mono text-base tracking-widest">{s.parentCode}</span></p>}
                <p className="mt-2 text-xs text-stone-500">Sign in at {origin}/portal/login</p>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
