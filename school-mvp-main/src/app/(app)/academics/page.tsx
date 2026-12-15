import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnDanger, btnGhost, input, label, td, th } from "@/lib/ui";
import {
  assignTeacher, createClass, createSubject, createTerm, deleteClass, deleteSubject,
  promoteClass, setCurrentTerm, setResultsPublished,
} from "../actions";

export default async function Academics({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { orgId, role } = await requireSchool("classes:view");
  const canClasses = can(role, "classes");
  const canTerms = can(role, "settings");
  const canResults = can(role, "results");
  const [terms, classes, subjects, members] = await Promise.all([
    prisma.term.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" } }),
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, include: { _count: { select: { students: true } } }, orderBy: { name: "asc" } }),
    prisma.subject.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.member.findMany({ where: { organizationId: orgId }, include: { user: true } }),
  ]);
  const y = new Date().getFullYear();

  return (
    <>
      <PageHeader title="Academics" subtitle="Terms, classes, class teachers and subjects." />
      <Notice msg={msg} />

      <Card title="Terms" className="mb-6">
        <ul className="divide-y divide-slate-100">
          {terms.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">{t.name} {t.session}</span>
                {t.isCurrent && <Badge tone="teal">Current</Badge>}
                <Badge tone={t.resultsPublished ? "navy" : "slate"}>{t.resultsPublished ? "Results published" : "Results hidden"}</Badge>
              </div>
              <div className="flex gap-2">
                {canTerms && !t.isCurrent && (
                  <form action={setCurrentTerm}><input type="hidden" name="termId" value={t.id} /><button className={btnGhost}>Make current</button></form>
                )}
                {canResults && (
                  <form action={setResultsPublished}>
                    <input type="hidden" name="termId" value={t.id} />
                    <input type="hidden" name="publish" value={t.resultsPublished ? "0" : "1"} />
                    <button className={btnGhost}>{t.resultsPublished ? "Hide results" : "Publish results"}</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
        {canTerms && (
          <form action={createTerm} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 md:grid-cols-[1fr_1fr_auto_auto] md:items-end">
            <div><label className={label}>Session</label><input name="session" defaultValue={`${y}/${y + 1}`} required className={input} /></div>
            <div><label className={label}>Term</label>
              <select name="name" className={input}><option>First Term</option><option>Second Term</option><option>Third Term</option></select></div>
            <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="makeCurrent" defaultChecked /> Make it current</label>
            <button className={btn}>Start term</button>
          </form>
        )}
        <p className="mt-2 text-xs text-slate-500">Starting a new term copies the class fees from the current one. Scores, remarks and payments start fresh for the new term.</p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Classes" className="lg:col-span-3">
          {canClasses && (
            <form action={createClass} className="mb-4 flex gap-2">
              <input name="name" placeholder="e.g. JSS 1A" required className={input} />
              <button className={btn}>Add class</button>
            </form>
          )}
          {classes.length === 0 ? (
            <Empty>No classes yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr><th className={th}>Class</th><th className={th}>Students</th><th className={th}>Class teacher</th><th /></tr></thead>
                <tbody>
                  {classes.map((c) => (
                    <tr key={c.id} className="border-t border-slate-100">
                      <td className={`${td} font-medium`}>{c.name}</td>
                      <td className={td}>{c._count.students}</td>
                      <td className={td}>
                        {canClasses ? (
                          <form action={assignTeacher} className="flex gap-1">
                            <input type="hidden" name="classId" value={c.id} />
                            <select name="teacherId" defaultValue={c.teacherId ?? ""} className={input}>
                              <option value="">Not assigned</option>
                              {members.map((m) => <option key={m.userId} value={m.userId}>{m.user.name}</option>)}
                            </select>
                            <button className={btnGhost}>Save</button>
                          </form>
                        ) : (
                          members.find((m) => m.userId === c.teacherId)?.user.name ?? "-"
                        )}
                      </td>
                      <td className={td}>
                        {canClasses && c._count.students === 0 && (
                          <form action={deleteClass}><input type="hidden" name="classId" value={c.id} /><button className={btnDanger}>Delete</button></form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card title="Subjects">
            {canClasses && (
              <form action={createSubject} className="mb-3 flex gap-2">
                <input name="name" placeholder="e.g. Civic Education" required className={input} />
                <button className={btn}>Add</button>
              </form>
            )}
            <ul className="divide-y divide-slate-100 text-sm">
              {subjects.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  {s.name}
                  {canClasses && <form action={deleteSubject}><input type="hidden" name="subjectId" value={s.id} /><button className="text-xs text-red-700 hover:underline">Delete</button></form>}
                </li>
              ))}
            </ul>
          </Card>

          {canClasses && classes.length > 1 && (
            <Card title="Promote a class">
              <p className="mb-3 text-sm text-slate-600">Move every active student from one class to another at the end of a session.</p>
              <form action={promoteClass} className="space-y-2">
                <select name="fromId" className={input}>{classes.map((c) => <option key={c.id} value={c.id}>From {c.name}</option>)}</select>
                <select name="toId" defaultValue={classes[1].id} className={input}>{classes.map((c) => <option key={c.id} value={c.id}>To {c.name}</option>)}</select>
                <button className={btn}>Move students</button>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
