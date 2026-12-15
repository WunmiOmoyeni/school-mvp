import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, card, input, td, th } from "@/lib/ui";
import { saveScores, setResultsPublished } from "../actions";

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ classId?: string; subjectId?: string }> }) {
  const { classId, subjectId } = await searchParams;
  const { orgId, term } = await requireSchool();
  const [classes, subjects] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.subject.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
  ]);
  const students =
    classId && subjectId
      ? await prisma.student.findMany({
          where: { organizationId: orgId, classId },
          include: { scores: { where: { subjectId, termId: term.id } } },
          orderBy: { lastName: "asc" },
        })
      : [];
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Results</h1>
      <p className="mb-4 text-sm text-stone-500">Continuous assessment is out of 40 and the exam is out of 60.</p>
      <form action={setResultsPublished} className="mb-4 flex items-center gap-3">
        <input type="hidden" name="publish" value={term.resultsPublished ? "0" : "1"} />
        <span className="text-sm">
          {term.resultsPublished ? "Results are visible to students and parents." : "Results are hidden from students and parents."}
        </span>
        <button className={btn}>{term.resultsPublished ? "Hide results" : "Publish results"}</button>
      </form>
      <form className="mb-6 flex max-w-xl gap-2">
        <select name="classId" defaultValue={classId} required className={input}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="subjectId" defaultValue={subjectId} required className={input}>
          <option value="">Choose a subject</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className={btn}>Open</button>
      </form>
      {classId && subjectId && (
        <form action={saveScores} className={card}>
          <input type="hidden" name="classId" value={classId} />
          <input type="hidden" name="subjectId" value={subjectId} />
          <table className="mb-4 w-full">
            <thead><tr><th className={th}>Student</th><th className={th}>CA /40</th><th className={th}>Exam /60</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-t border-stone-100">
                  <td className={td}>{s.lastName} {s.firstName}</td>
                  <td className={td}><input type="number" min={0} max={40} name={`ca_${s.id}`} defaultValue={s.scores[0]?.ca ?? 0} className={`${input} w-24`} /></td>
                  <td className={td}><input type="number" min={0} max={60} name={`exam_${s.id}`} defaultValue={s.scores[0]?.exam ?? 0} className={`${input} w-24`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length === 0 ? <p className="text-sm text-stone-500">No students in this class yet.</p> : <button className={btn}>Save scores</button>}
        </form>
      )}
    </>
  );
}
