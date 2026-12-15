import { prisma } from "./prisma";

/** Total score (CA + exam across all subjects) for every student in a class, for one term. */
export async function classTotals(orgId: string, termId: string, classId: string) {
  const rows = await prisma.score.groupBy({
    by: ["studentId"],
    where: { organizationId: orgId, termId, student: { classId, status: "ACTIVE" } },
    _sum: { ca: true, exam: true },
  });
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(r.studentId, (r._sum.ca ?? 0) + (r._sum.exam ?? 0));
  return totals;
}

/** Standard competition ranking: equal totals share a position. */
export function positionOf(totals: Map<string, number>, studentId: string) {
  const mine = totals.get(studentId);
  if (mine === undefined) return null;
  let better = 0;
  for (const t of totals.values()) if (t > mine) better++;
  return { position: better + 1, outOf: totals.size };
}
