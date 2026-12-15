import { Card, Empty, PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { gradeFor, ordinal } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnNavy, input } from "@/lib/ui";

export default async function Broadsheet({ searchParams }: { searchParams: Promise<{ classId?: string; term?: string }> }) {
  const { classId, term: termParam } = await searchParams;
  const { orgId, term: current } = await requireSchool("results");
  const termId = termParam ?? current.id;
  const [classes, terms, subjects] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.term.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" } }),
    prisma.subject.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
  ]);
  const students = classId
    ? await prisma.student.findMany({
        where: { organizationId: orgId, classId, status: "ACTIVE" },
        include: { scores: { where: { termId } } },
      })
    : [];

  const rows = students
    .map((s) => {
      const total = s.scores.reduce((a, x) => a + x.ca + x.exam, 0);
      return { s, total, avg: s.scores.length ? total / s.scores.length : 0 };
    })
    .sort((a, b) => b.total - a.total || a.s.lastName.localeCompare(b.s.lastName))
    .map((r, _i, all) => ({ ...r, position: 1 + all.filter((o) => o.total > r.total).length }));
  const cls = classes.find((c) => c.id === classId);
  const term = terms.find((t) => t.id === termId);

  return (
    <>
      <PageHeader title="Broadsheet" subtitle="Every student's total per subject, with class positions.">
        {classId && <PrintButton className={btn} />}
      </PageHeader>
      <form className="no-print mb-6 flex max-w-2xl flex-wrap gap-2">
        <select name="classId" defaultValue={classId} required className={`${input} flex-1`}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="term" defaultValue={termId} className={`${input} flex-1`}>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.session}</option>)}
        </select>
        <button className={btnNavy}>Open</button>
      </form>
      {classId && (
        <Card>
          <h2 className="mb-3 text-base font-semibold">{cls?.name}, {term?.name} {term?.session}</h2>
          {rows.length === 0 ? (
            <Empty>No active students in this class.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">Pos.</th><th className="py-2 pr-3">Student</th>
                    {subjects.map((sub) => <th key={sub.id} className="py-2 pr-3">{sub.name}</th>)}
                    <th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Avg</th><th className="py-2">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.s.id} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-semibold text-teal-700">{r.total > 0 ? ordinal(r.position) : "-"}</td>
                      <td className="whitespace-nowrap py-2 pr-3">{r.s.lastName} {r.s.firstName}</td>
                      {subjects.map((sub) => {
                        const x = r.s.scores.find((sc) => sc.subjectId === sub.id);
                        return <td key={sub.id} className="py-2 pr-3">{x ? x.ca + x.exam : "-"}</td>;
                      })}
                      <td className="py-2 pr-3 font-semibold">{r.total}</td>
                      <td className="py-2 pr-3">{r.avg.toFixed(1)}</td>
                      <td className="py-2">{r.total > 0 ? gradeFor(r.avg).grade : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
