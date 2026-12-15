import { prisma } from "./prisma";
import { classTotals, positionOf } from "./results";

/** Everything a report card needs for one student and one term. */
export async function getReport(orgId: string, studentId: string, termId: string) {
  const student = await prisma.student.findFirst({
    where: { id: studentId, organizationId: orgId },
    include: { schoolClass: true },
  });
  const term = await prisma.term.findFirst({ where: { id: termId, organizationId: orgId } });
  if (!student || !term) return null;

  const [school, profile, scores, totals, att, remark] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId } }),
    prisma.schoolProfile.findUnique({ where: { organizationId: orgId } }),
    prisma.score.findMany({
      where: { studentId, termId },
      include: { subject: true },
      orderBy: { subject: { name: "asc" } },
    }),
    classTotals(orgId, termId, student.classId),
    prisma.attendance.groupBy({ by: ["status"], where: { studentId }, _count: { _all: true } }),
    prisma.reportRemark.findUnique({ where: { studentId_termId: { studentId, termId } } }),
  ]);

  const total = scores.reduce((a, s) => a + s.ca + s.exam, 0);
  const average = scores.length ? total / scores.length : 0;
  const days = (st: string) => att.find((a) => a.status === st)?._count._all ?? 0;

  return {
    school: school!,
    profile,
    student,
    term,
    scores,
    total,
    average,
    rank: positionOf(totals, studentId),
    attendance: { present: days("PRESENT"), late: days("LATE"), absent: days("ABSENT") },
    remark,
  };
}

export type Report = NonNullable<Awaited<ReturnType<typeof getReport>>>;
