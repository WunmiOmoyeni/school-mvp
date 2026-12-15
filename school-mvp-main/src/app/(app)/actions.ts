"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ASSIGNABLE_ROLES } from "@/lib/permissions";
import { newCode } from "@/lib/portal";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import type { CodesState, Slip } from "@/lib/slip";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string, max = 1_000_000_000) =>
  Math.max(0, Math.min(max, Math.round(Number(f.get(k) ?? 0)) || 0));

function back(path: string, msg?: string): never {
  redirect(msg ? `${path}${path.includes("?") ? "&" : "?"}msg=${encodeURIComponent(msg)}` : path);
}

// ---------- Academics ----------
export async function createClass(f: FormData) {
  const { orgId } = await requireSchool("classes");
  const name = str(f, "name");
  if (!name) return;
  await prisma.schoolClass.upsert({
    where: { organizationId_name: { organizationId: orgId, name } },
    update: {},
    create: { organizationId: orgId, name },
  });
  revalidatePath("/academics");
}

export async function assignTeacher(f: FormData) {
  const { orgId } = await requireSchool("classes");
  const teacherId = str(f, "teacherId") || null;
  if (teacherId && !(await prisma.member.findFirst({ where: { organizationId: orgId, userId: teacherId } }))) return;
  await prisma.schoolClass.updateMany({ where: { id: str(f, "classId"), organizationId: orgId }, data: { teacherId } });
  revalidatePath("/academics");
}

export async function deleteClass(f: FormData) {
  const { orgId } = await requireSchool("classes");
  const id = str(f, "classId");
  if ((await prisma.student.count({ where: { classId: id, organizationId: orgId } })) > 0) {
    back("/academics", "That class still has students. Move or remove them first.");
  }
  await prisma.schoolClass.deleteMany({ where: { id, organizationId: orgId } });
  revalidatePath("/academics");
}

export async function promoteClass(f: FormData) {
  const { orgId } = await requireSchool("classes");
  const from = str(f, "fromId");
  const to = str(f, "toId");
  if (!from || !to || from === to) back("/academics", "Choose two different classes.");
  const n = await prisma.schoolClass.count({ where: { id: { in: [from, to] }, organizationId: orgId } });
  if (n !== 2) back("/academics", "Class not found.");
  const res = await prisma.student.updateMany({
    where: { organizationId: orgId, classId: from, status: "ACTIVE" },
    data: { classId: to },
  });
  back("/academics", `Moved ${res.count} students.`);
}

export async function createSubject(f: FormData) {
  const { orgId } = await requireSchool("classes");
  const name = str(f, "name");
  if (!name) return;
  await prisma.subject.upsert({
    where: { organizationId_name: { organizationId: orgId, name } },
    update: {},
    create: { organizationId: orgId, name },
  });
  revalidatePath("/academics");
}

export async function deleteSubject(f: FormData) {
  const { orgId } = await requireSchool("classes");
  const id = str(f, "subjectId");
  if ((await prisma.score.count({ where: { subjectId: id, organizationId: orgId } })) > 0) {
    back("/academics", "That subject already has scores, so it can't be deleted.");
  }
  await prisma.subject.deleteMany({ where: { id, organizationId: orgId } });
  revalidatePath("/academics");
}

export async function createTerm(f: FormData) {
  const { orgId, term: current } = await requireSchool("settings");
  const session = str(f, "session");
  const name = str(f, "name");
  if (!session || !name) return;
  const makeCurrent = f.get("makeCurrent") === "on";
  await prisma.$transaction(async (tx) => {
    if (makeCurrent) await tx.term.updateMany({ where: { organizationId: orgId }, data: { isCurrent: false } });
    const t = await tx.term.create({ data: { organizationId: orgId, session, name, isCurrent: makeCurrent } });
    const fees = await tx.classFee.findMany({ where: { organizationId: orgId, termId: current.id } });
    if (fees.length) {
      await tx.classFee.createMany({
        data: fees.map((x) => ({ organizationId: orgId, classId: x.classId, termId: t.id, amount: x.amount })),
      });
    }
  });
  back("/academics", makeCurrent ? "New term started. Fees were copied from the previous term." : "Term added.");
}

export async function setCurrentTerm(f: FormData) {
  const { orgId } = await requireSchool("settings");
  const id = str(f, "termId");
  await prisma.$transaction([
    prisma.term.updateMany({ where: { organizationId: orgId }, data: { isCurrent: false } }),
    prisma.term.updateMany({ where: { id, organizationId: orgId }, data: { isCurrent: true } }),
  ]);
  revalidatePath("/academics");
}

export async function setResultsPublished(f: FormData) {
  const { orgId } = await requireSchool("results");
  await prisma.term.updateMany({
    where: { id: str(f, "termId"), organizationId: orgId },
    data: { resultsPublished: str(f, "publish") === "1" },
  });
  revalidatePath("/results");
  revalidatePath("/academics");
}

// ---------- Students ----------
function studentData(f: FormData) {
  const dob = str(f, "dob");
  return {
    firstName: str(f, "firstName"),
    lastName: str(f, "lastName"),
    gender: str(f, "gender") || null,
    dateOfBirth: dob ? new Date(dob) : null,
    guardianName: str(f, "guardianName") || null,
    guardianPhone: str(f, "guardianPhone") || null,
    guardianEmail: str(f, "guardianEmail") || null,
  };
}

export async function createStudent(f: FormData) {
  const { orgId } = await requireSchool("students");
  const admissionNo = str(f, "admissionNo");
  const classId = str(f, "classId");
  if (!admissionNo || !classId) return;
  if (!(await prisma.schoolClass.findFirst({ where: { id: classId, organizationId: orgId } }))) return;
  if (await prisma.student.findUnique({ where: { organizationId_admissionNo: { organizationId: orgId, admissionNo } } })) {
    back("/students/new", "That admission number is already in use.");
  }
  await prisma.student.create({ data: { organizationId: orgId, admissionNo, classId, ...studentData(f) } });
  back("/students", "Student enrolled.");
}

export async function updateStudent(f: FormData) {
  const { orgId } = await requireSchool("students");
  const id = str(f, "studentId");
  const classId = str(f, "classId");
  const status = ["ACTIVE", "WITHDRAWN", "GRADUATED"].includes(str(f, "status")) ? str(f, "status") : "ACTIVE";
  if (!(await prisma.schoolClass.findFirst({ where: { id: classId, organizationId: orgId } }))) return;
  await prisma.student.updateMany({ where: { id, organizationId: orgId }, data: { classId, status, ...studentData(f) } });
  back(`/students/${id}`, "Changes saved.");
}

export async function deleteStudent(f: FormData) {
  const { orgId } = await requireSchool("students");
  await prisma.student.deleteMany({ where: { id: str(f, "studentId"), organizationId: orgId } });
  back("/students", "Student deleted.");
}

/** CSV columns: admission no, first name, last name, class, gender, guardian name, guardian phone, guardian email */
export async function importStudents(f: FormData) {
  const { orgId } = await requireSchool("students");
  const lines = String(f.get("csv") ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 500);
  const classes = await prisma.schoolClass.findMany({ where: { organizationId: orgId } });
  const byName = new Map(classes.map((c) => [c.name.toLowerCase(), c.id]));
  let ok = 0;
  let skipped = 0;
  for (const line of lines) {
    const [adm, first, last, cls, gender, gName, gPhone, gEmail] = line.split(",").map((x) => x.trim());
    if ((adm ?? "").toLowerCase().replace(/[\s._-]/g, "") === "admissionno") continue; // header row
    if (!adm || !first || !last || !cls) {
      skipped++;
      continue;
    }
    let classId = byName.get(cls.toLowerCase());
    if (!classId) {
      const c = await prisma.schoolClass.create({ data: { organizationId: orgId, name: cls } });
      classId = c.id;
      byName.set(cls.toLowerCase(), c.id);
    }
    try {
      await prisma.student.create({
        data: {
          organizationId: orgId, admissionNo: adm, firstName: first, lastName: last, classId,
          gender: gender || null, guardianName: gName || null, guardianPhone: gPhone || null, guardianEmail: gEmail || null,
        },
      });
      ok++;
    } catch {
      skipped++; // duplicate admission number
    }
  }
  back("/students", `Imported ${ok} students, skipped ${skipped}.`);
}

// ---------- Attendance, results, remarks ----------
export async function saveAttendance(f: FormData) {
  const { orgId } = await requireSchool("attendance");
  const classId = str(f, "classId");
  const date = new Date(str(f, "date"));
  const students = await prisma.student.findMany({ where: { organizationId: orgId, classId, status: "ACTIVE" } });
  await prisma.$transaction(
    students.map((s) => {
      const raw = str(f, `status_${s.id}`);
      const status = (["PRESENT", "ABSENT", "LATE"].includes(raw) ? raw : "PRESENT") as "PRESENT" | "ABSENT" | "LATE";
      return prisma.attendance.upsert({
        where: { studentId_date: { studentId: s.id, date } },
        update: { status },
        create: { organizationId: orgId, studentId: s.id, date, status },
      });
    }),
  );
  back(`/attendance?classId=${classId}&date=${str(f, "date")}`, "Attendance saved.");
}

export async function saveScores(f: FormData) {
  const { orgId, term } = await requireSchool("results");
  const classId = str(f, "classId");
  const subjectId = str(f, "subjectId");
  if (!(await prisma.subject.findFirst({ where: { id: subjectId, organizationId: orgId } }))) return;
  const students = await prisma.student.findMany({ where: { organizationId: orgId, classId, status: "ACTIVE" } });
  await prisma.$transaction(
    students.map((s) => {
      const ca = int(f, `ca_${s.id}`, 40);
      const exam = int(f, `exam_${s.id}`, 60);
      return prisma.score.upsert({
        where: { studentId_subjectId_termId: { studentId: s.id, subjectId, termId: term.id } },
        update: { ca, exam },
        create: { organizationId: orgId, studentId: s.id, subjectId, termId: term.id, ca, exam },
      });
    }),
  );
  back(`/results?classId=${classId}&subjectId=${subjectId}`, "Scores saved.");
}

export async function saveRemarks(f: FormData) {
  const { orgId } = await requireSchool("results");
  const studentId = str(f, "studentId");
  const termId = str(f, "termId");
  const [student, term] = await Promise.all([
    prisma.student.findFirst({ where: { id: studentId, organizationId: orgId } }),
    prisma.term.findFirst({ where: { id: termId, organizationId: orgId } }),
  ]);
  if (!student || !term) return;
  const data = { teacher: str(f, "teacher") || null, principal: str(f, "principal") || null };
  await prisma.reportRemark.upsert({
    where: { studentId_termId: { studentId, termId } },
    update: data,
    create: { organizationId: orgId, studentId, termId, ...data },
  });
  back(`/students/${studentId}/report?term=${termId}`, "Remarks saved.");
}

// ---------- Fees ----------
export async function setClassFee(f: FormData) {
  const { orgId, term } = await requireSchool("fees");
  const classId = str(f, "classId");
  if (!(await prisma.schoolClass.findFirst({ where: { id: classId, organizationId: orgId } }))) return;
  const amount = int(f, "amount");
  await prisma.classFee.upsert({
    where: { classId_termId: { classId, termId: term.id } },
    update: { amount },
    create: { organizationId: orgId, classId, termId: term.id, amount },
  });
  revalidatePath("/fees");
}

export async function recordPayment(f: FormData) {
  const { orgId, term, user } = await requireSchool("fees");
  const studentId = str(f, "studentId");
  const amount = int(f, "amount");
  if (amount <= 0) back("/fees", "Enter an amount greater than zero.");
  if (!(await prisma.student.findFirst({ where: { id: studentId, organizationId: orgId } }))) return;
  const p = await prisma.payment.create({
    data: {
      organizationId: orgId, studentId, termId: term.id, amount,
      method: str(f, "method") || "cash",
      note: str(f, "note") || null,
      recordedBy: user.name,
      receiptNo: `RC-${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString("hex").toUpperCase()}`,
    },
  });
  redirect(`/fees/receipt/${p.id}`);
}

export async function deletePayment(f: FormData) {
  const { orgId } = await requireSchool("fees");
  await prisma.payment.deleteMany({ where: { id: str(f, "paymentId"), organizationId: orgId } });
  revalidatePath("/fees");
}

// ---------- Notices ----------
export async function createNotice(f: FormData) {
  const { orgId, user } = await requireSchool("notices");
  const title = str(f, "title");
  const body = str(f, "body");
  if (!title || !body) return;
  const audience = ["ALL", "PARENTS", "STUDENTS"].includes(str(f, "audience")) ? str(f, "audience") : "ALL";
  await prisma.announcement.create({ data: { organizationId: orgId, title, body, audience, author: user.name } });
  revalidatePath("/notices");
}

export async function deleteNotice(f: FormData) {
  const { orgId } = await requireSchool("notices");
  await prisma.announcement.deleteMany({ where: { id: str(f, "noticeId"), organizationId: orgId } });
  revalidatePath("/notices");
}

// ---------- Timetable ----------
export async function saveTimetable(f: FormData) {
  const { orgId } = await requireSchool("timetable");
  const classId = str(f, "classId");
  if (!(await prisma.schoolClass.findFirst({ where: { id: classId, organizationId: orgId } }))) return;
  const subjects = new Set((await prisma.subject.findMany({ where: { organizationId: orgId } })).map((s) => s.id));
  const ops = [];
  for (let day = 1; day <= 5; day++) {
    for (let period = 1; period <= 8; period++) {
      const subjectId = str(f, `slot_${day}_${period}`);
      ops.push(
        subjects.has(subjectId)
          ? prisma.timetableSlot.upsert({
              where: { classId_day_period: { classId, day, period } },
              update: { subjectId },
              create: { organizationId: orgId, classId, day, period, subjectId },
            })
          : prisma.timetableSlot.deleteMany({ where: { classId, day, period, organizationId: orgId } }),
      );
    }
  }
  await prisma.$transaction(ops);
  back(`/timetable?classId=${classId}`, "Timetable saved.");
}

// ---------- Staff ----------
export async function addStaff(f: FormData) {
  const { orgId } = await requireSchool("staff");
  const email = str(f, "email").toLowerCase();
  const role = str(f, "role");
  if (!email || !(ASSIGNABLE_ROLES as readonly string[]).includes(role)) return;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) back("/staff", "No account with that email yet. Ask them to create an account on the sign-in page first.");
  if (await prisma.member.findFirst({ where: { organizationId: orgId, userId: user.id } })) {
    back("/staff", "That person is already on your staff.");
  }
  await prisma.member.create({
    data: { id: randomBytes(16).toString("hex"), organizationId: orgId, userId: user.id, role, createdAt: new Date() },
  });
  back("/staff", `${user.name} added as ${role}. They can sign in now.`);
}

export async function setStaffRole(f: FormData) {
  const { orgId } = await requireSchool("staff");
  const role = str(f, "role");
  if (!(ASSIGNABLE_ROLES as readonly string[]).includes(role)) return;
  await prisma.member.updateMany({
    where: { id: str(f, "memberId"), organizationId: orgId, NOT: { role: "owner" } },
    data: { role },
  });
  revalidatePath("/staff");
}

export async function removeStaff(f: FormData) {
  const { orgId } = await requireSchool("staff");
  const m = await prisma.member.findFirst({ where: { id: str(f, "memberId"), organizationId: orgId } });
  if (!m || m.role === "owner") return;
  await prisma.$transaction([
    prisma.member.delete({ where: { id: m.id } }),
    prisma.schoolClass.updateMany({ where: { organizationId: orgId, teacherId: m.userId }, data: { teacherId: null } }),
  ]);
  revalidatePath("/staff");
}

// ---------- Settings ----------
export async function saveProfile(f: FormData) {
  const { orgId } = await requireSchool("settings");
  const name = str(f, "name");
  const data = {
    address: str(f, "address") || null,
    phone: str(f, "phone") || null,
    email: str(f, "email") || null,
    motto: str(f, "motto") || null,
    principalName: str(f, "principalName") || null,
  };
  if (name) await prisma.organization.update({ where: { id: orgId }, data: { name } });
  await prisma.schoolProfile.upsert({
    where: { organizationId: orgId },
    update: data,
    create: { organizationId: orgId, ...data },
  });
  back("/settings", "School details saved.");
}

// ---------- Portal codes ----------
/** Issues portal codes for a class. Only hashes are stored, so the plain codes are returned once. */
export async function generateCodes(_prev: CodesState, f: FormData): Promise<CodesState> {
  const { orgId } = await requireSchool("access");
  const classId = str(f, "classId");
  const reset = f.get("reset") === "on";
  const students = await prisma.student.findMany({
    where: { organizationId: orgId, classId, status: "ACTIVE" },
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
