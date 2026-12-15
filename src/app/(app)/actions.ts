"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { newCode } from "@/lib/portal";
import type { CodesState, Slip } from "@/lib/slip";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string, max: number) =>
  Math.max(0, Math.min(max, Math.round(Number(f.get(k) ?? 0)) || 0));

export async function createClass(f: FormData) {
  const { orgId } = await requireSchool();
  const name = str(f, "name");
  if (!name) return;
  await prisma.schoolClass.upsert({
    where: { organizationId_name: { organizationId: orgId, name } },
    update: {},
    create: { organizationId: orgId, name },
  });
  revalidatePath("/classes");
}

export async function createStudent(f: FormData) {
  const { orgId } = await requireSchool();
  const admissionNo = str(f, "admissionNo");
  const classId = str(f, "classId");
  if (!admissionNo || !classId) return;
  await prisma.student.create({
    data: {
      organizationId: orgId,
      admissionNo,
      classId,
      firstName: str(f, "firstName"),
      lastName: str(f, "lastName"),
      guardianName: str(f, "guardianName") || null,
      guardianPhone: str(f, "guardianPhone") || null,
      guardianEmail: str(f, "guardianEmail") || null,
    },
  });
  revalidatePath("/students");
  redirect("/students");
}

export async function saveAttendance(f: FormData) {
  const { orgId } = await requireSchool();
  const classId = str(f, "classId");
  const date = new Date(str(f, "date"));
  const students = await prisma.student.findMany({ where: { organizationId: orgId, classId } });
  await prisma.$transaction(
    students.map((s) => {
      const status = (str(f, `status_${s.id}`) || "PRESENT") as "PRESENT" | "ABSENT" | "LATE";
      return prisma.attendance.upsert({
        where: { studentId_date: { studentId: s.id, date } },
        update: { status },
        create: { organizationId: orgId, studentId: s.id, date, status },
      });
    }),
  );
  revalidatePath("/attendance");
}

export async function saveScores(f: FormData) {
  const { orgId, term } = await requireSchool();
  const classId = str(f, "classId");
  const subjectId = str(f, "subjectId");
  const students = await prisma.student.findMany({ where: { organizationId: orgId, classId } });
  await prisma.$transaction(
    students.map((s) => {
      const ca = num(f, `ca_${s.id}`, 40);
      const exam = num(f, `exam_${s.id}`, 60);
      return prisma.score.upsert({
        where: { studentId_subjectId_termId: { studentId: s.id, subjectId, termId: term.id } },
        update: { ca, exam },
        create: { organizationId: orgId, studentId: s.id, subjectId, termId: term.id, ca, exam },
      });
    }),
  );
  revalidatePath("/results");
}

export async function setClassFee(f: FormData) {
  const { orgId, term } = await requireSchool();
  const classId = str(f, "classId");
  const amount = Math.max(0, Math.round(Number(f.get("amount") ?? 0)) || 0);
  await prisma.classFee.upsert({
    where: { classId_termId: { classId, termId: term.id } },
    update: { amount },
    create: { organizationId: orgId, classId, termId: term.id, amount },
  });
  revalidatePath("/fees");
}

export async function recordPayment(f: FormData) {
  const { orgId, term } = await requireSchool();
  const amount = Math.round(Number(f.get("amount") ?? 0)) || 0;
  if (amount <= 0) return;
  await prisma.payment.create({
    data: { organizationId: orgId, studentId: str(f, "studentId"), termId: term.id, amount, method: str(f, "method") || "cash" },
  });
  revalidatePath("/fees");
  revalidatePath("/dashboard");
}

export async function setResultsPublished(f: FormData) {
  const { term } = await requireSchool();
  await prisma.term.update({ where: { id: term.id }, data: { resultsPublished: str(f, "publish") === "1" } });
  revalidatePath("/results");
}

/** Issues portal codes for a class. Only hashes are stored, so the plain codes are returned once. */
export async function generateCodes(_prev: CodesState, f: FormData): Promise<CodesState> {
  const { orgId } = await requireSchool();
  const classId = str(f, "classId");
  const reset = f.get("reset") === "on";
  const students = await prisma.student.findMany({
    where: { organizationId: orgId, classId },
    include: { schoolClass: true },
    orderBy: { lastName: "asc" },
  });
  const slips: Slip[] = [];
  for (const s of students) {
    const slip: Slip = { name: `${s.lastName} ${s.firstName}`, admissionNo: s.admissionNo, className: s.schoolClass.name };
    const data: { studentCodeHash?: string; parentCodeHash?: string } = {};
    if (reset || !s.studentCodeHash) {
      const c = newCode();
      slip.studentCode = c.display;
      data.studentCodeHash = c.hash;
    }
    if (reset || !s.parentCodeHash) {
      const c = newCode();
      slip.parentCode = c.display;
      data.parentCodeHash = c.hash;
    }
    if (!slip.studentCode && !slip.parentCode) continue;
    await prisma.student.update({ where: { id: s.id }, data });
    if (reset) await prisma.portalSession.deleteMany({ where: { studentId: s.id } }); // old codes stop working immediately
    slips.push(slip);
  }
  return { slips, done: true };
}
