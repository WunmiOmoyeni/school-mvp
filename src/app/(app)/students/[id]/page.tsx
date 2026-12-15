import { notFound } from "next/navigation";
import { gradeFor, naira } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { card, td, th } from "@/lib/ui";

export default async function ReportCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { orgId, school, term } = await requireSchool();
  const student = await prisma.student.findFirst({
    where: { id, organizationId: orgId },
    include: { schoolClass: true },
  });
  if (!student) notFound();

  const [scores, att, fee, paid] = await Promise.all([
    prisma.score.findMany({ where: { studentId: id, termId: term.id }, include: { subject: true }, orderBy: { subject: { name: "asc" } } }),
    prisma.attendance.groupBy({ by: ["status"], where: { studentId: id }, _count: { _all: true } }),
    prisma.classFee.findUnique({ where: { classId_termId: { classId: student.classId, termId: term.id } } }),
    prisma.payment.aggregate({ where: { studentId: id, termId: term.id }, _sum: { amount: true } }),
  ]);
  const totals = scores.map((s) => s.ca + s.exam);
  const sum = totals.reduce((a, b) => a + b, 0);
  const avg = totals.length ? sum / totals.length : 0;
  const days = (st: string) => att.find((a) => a.status === st)?._count._all ?? 0;
  const owing = Math.max(0, (fee?.amount ?? 0) - (paid._sum.amount ?? 0));

  return (
    <div className={`${card} mx-auto max-w-2xl`}>
      <h1 className="text-lg font-semibold">{school.name}</h1>
      <p className="mb-4 text-sm text-stone-500">Report card: {term.name}, {term.session}</p>
      <p className="mb-4 text-sm">
        <b>{student.lastName} {student.firstName}</b> ({student.admissionNo}), {student.schoolClass.name}
      </p>
      <table className="mb-4 w-full">
        <thead><tr><th className={th}>Subject</th><th className={th}>CA /40</th><th className={th}>Exam /60</th><th className={th}>Total</th><th className={th}>Grade</th><th className={th}>Remark</th></tr></thead>
        <tbody>
          {scores.map((s) => {
            const t = s.ca + s.exam;
            const g = gradeFor(t);
            return (
              <tr key={s.id} className="border-t border-stone-100">
                <td className={td}>{s.subject.name}</td><td className={td}>{s.ca}</td><td className={td}>{s.exam}</td>
                <td className={td}>{t}</td><td className={td}>{g.grade}</td><td className={td}>{g.remark}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {scores.length === 0 && <p className="mb-4 text-sm text-stone-500">No results entered for this term yet.</p>}
      <p className="text-sm">Total: <b>{sum}</b> &nbsp; Average: <b>{avg.toFixed(1)}</b></p>
      <p className="mt-1 text-sm">Attendance: {days("PRESENT")} present, {days("LATE")} late, {days("ABSENT")} absent</p>
      <p className="mt-1 text-sm">Fees outstanding: <b>{naira(owing)}</b></p>
      <p className="no-print mt-6 text-xs text-stone-500">Use your browser&apos;s Print (Ctrl+P) to save this as a PDF for the parent.</p>
    </div>
  );
}
