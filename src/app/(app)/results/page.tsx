import Link from "next/link";
import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnGhost, btnNavy, input, td, th } from "@/lib/ui";
import { saveScores, setResultsPublished } from "../actions";

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ classId?: string; subjectId?: string; msg?: string }> }) {
  const { classId, subjectId, msg } = await searchParams;
  const { orgId, term } = await requireSchool("results");
  const [classes, subjects] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.subject.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
  ]);
  const students =
    classId && subjectId
      ? await prisma.student.findMany({
          where: { organizationId: orgId, classId, status: "ACTIVE" },
          include: { scores: { where: { subjectId, termId: term.id } } },
          orderBy: { lastName: "asc" },
        })
      : [];

  return (
    <>
      <PageHeader title="Results" subtitle={`Entering scores for ${term.name} ${term.session}. CA is out of 40 and the exam is out of 60.`}>
        <Link href="/results/broadsheet" className={btnGhost}>Broadsheet</Link>
      </PageHeader>
      <Notice msg={msg} />
      <Card className="mb-6">
        <form action={setResultsPublished} className="flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="termId" value={term.id} />
          <input type="hidden" name="publish" value={term.resultsPublished ? "0" : "1"} />
          <p className="flex items-center gap-2 text-sm">
            <Badge tone={term.resultsPublished ? "teal" : "amber"}>{term.resultsPublished ? "Published" : "Hidden"}</Badge>
            {term.resultsPublished ? "Students and parents can see this term's results." : "Students and parents can't see this term's results yet."}
          </p>
          <button className={term.resultsPublished ? btnGhost : btn}>{term.resultsPublished ? "Hide results" : "Publish results"}</button>
        </form>
      </Card>
      <form className="mb-6 flex max-w-2xl flex-wrap gap-2">
        <select name="classId" defaultValue={classId} required className={`${input} flex-1`}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="subjectId" defaultValue={subjectId} required className={`${input} flex-1`}>
          <option value="">Choose a subject</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className={btnNavy}>Open</button>
      </form>
      {classId && subjectId && (
        <Card>
          {students.length === 0 ? (
            <Empty>No active students in this class.</Empty>
          ) : (
            <form action={saveScores}>
              <input type="hidden" name="classId" value={classId} />
              <input type="hidden" name="subjectId" value={subjectId} />
              <table className="mb-4 w-full">
                <thead><tr><th className={th}>Student</th><th className={th}>CA /40</th><th className={th}>Exam /60</th></tr></thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className={td}>{s.lastName} {s.firstName}</td>
                      <td className={td}><input type="number" min={0} max={40} name={`ca_${s.id}`} defaultValue={s.scores[0]?.ca ?? 0} className={`${input} w-24`} /></td>
                      <td className={td}><input type="number" min={0} max={60} name={`exam_${s.id}`} defaultValue={s.scores[0]?.exam ?? 0} className={`${input} w-24`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className={btn}>Save scores</button>
            </form>
          )}
        </Card>
      )}
    </>
  );
}
