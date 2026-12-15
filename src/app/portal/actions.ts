"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createPortalSession, destroyPortalSession, hashCode, normalizeCode } from "@/lib/portal";
import { prisma } from "@/lib/prisma";

const MAX_FAILS = 10;
const WINDOW_MS = 15 * 60_000;

export async function portalLogin(_prev: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const since = new Date(Date.now() - WINDOW_MS);

  const fails = await prisma.loginAttempt.count({ where: { key: ip, createdAt: { gte: since } } });
  if (fails >= MAX_FAILS) return { error: "Too many wrong attempts. Please try again in 15 minutes." };

  const code = normalizeCode(String(f.get("code") ?? ""));
  const h = hashCode(code);
  const student = code.length === 10 ? await prisma.student.findUnique({ where: { studentCodeHash: h } }) : null;
  const parent = code.length === 10 && !student ? await prisma.student.findUnique({ where: { parentCodeHash: h } }) : null;
  const match = student ?? parent;

  if (!match) {
    await prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: since } } });
    await prisma.loginAttempt.create({ data: { key: ip } });
    return { error: "That code isn't right. Check it and try again." };
  }

  await createPortalSession(match.id, student ? "STUDENT" : "PARENT");
  redirect("/portal");
}

export async function portalLogout() {
  await destroyPortalSession();
  redirect("/portal/login");
}
