import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";

const COOKIE = "portal_session";
const SESSION_HOURS = 12;
// No I, O, 0 or 1, so codes are easy to read out and type. 32 characters divides 256 evenly (no bias).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const hashCode = (s: string) => createHash("sha256").update(s).digest("hex");
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** 10 random characters (~50 bits). Only the hash is stored; `display` is shown once to the admin. */
export function newCode() {
  const raw = Array.from(randomBytes(10), (b) => ALPHABET[b % 32]).join("");
  return { display: `${raw.slice(0, 5)}-${raw.slice(5)}`, hash: hashCode(raw) };
}

export async function createPortalSession(studentId: string, role: "STUDENT" | "PARENT") {
  const token = randomBytes(32).toString("hex");
  await prisma.portalSession.create({
    data: { tokenHash: hashCode(token), studentId, role, expiresAt: new Date(Date.now() + SESSION_HOURS * 3600_000) },
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function getPortalSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await prisma.portalSession.findUnique({
    where: { tokenHash: hashCode(token) },
    include: { student: { include: { schoolClass: true } } },
  });
  if (!s || s.expiresAt < new Date()) return null;
  return s;
}

export async function requirePortal() {
  const s = await getPortalSession();
  if (!s) redirect("/portal/login");
  return s;
}

export async function destroyPortalSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await prisma.portalSession.deleteMany({ where: { tokenHash: hashCode(token) } });
  jar.delete(COOKIE);
}
