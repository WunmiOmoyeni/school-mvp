import { Card, Empty, Notice, PageHeader } from "@/components/ui";
import { DAYS, TimetableGrid } from "@/components/timetable-grid";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnNavy, input, td, th } from "@/lib/ui";
import { saveTimetable } from "../actions";

export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ classId?: string; msg?: string }> }) {
  const { classId, msg } = await searchParams;
  const { orgId, role } = await requireSchool("timetable:view");
  const canEdit = can(role, "timetable");
  const [classes, subjects] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.subject.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
  ]);
  const slots = classId ? await prisma.timetableSlot.findMany({ where: { organizationId: orgId, classId }, include: { subject: true } }) : [];

  return (
    <>
      <PageHeader title="Timetable" subtitle="Weekly timetable per class, shown to students and parents in the portal." />
      <Notice msg={msg} />
      <form className="mb-6 flex max-w-md gap-2">
        <select name="classId" defaultValue={classId} required className={input}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className={btnNavy}>Open</button>
      </form>
      {classId && (
        <Card>
          {!canEdit ? (
            <TimetableGrid slots={slots} />
          ) : subjects.length === 0 ? (
            <Empty>Add subjects under Academics first.</Empty>
          ) : (
            <form action={saveTimetable}>
              <input type="hidden" name="classId" value={classId} />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px]">
                  <thead><tr><th className={th}>Period</th>{DAYS.map((d) => <th key={d} className={th}>{d}</th>)}</tr></thead>
                  <tbody>
                    {Array.from({ length: 8 }, (_, i) => i + 1).map((p) => (
                      <tr key={p} className="border-t border-slate-100">
                        <td className={`${td} text-slate-500`}>{p}</td>
                        {DAYS.map((_, i) => (
                          <td key={i} className="py-1.5 pr-2">
                            <select name={`slot_${i + 1}_${p}`} defaultValue={slots.find((s) => s.day === i + 1 && s.period === p)?.subjectId ?? ""} className={input}>
                              <option value="">-</option>
                              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button className={`${btn} mt-4`}>Save timetable</button>
            </form>
          )}
        </Card>
      )}
    </>
  );
}
