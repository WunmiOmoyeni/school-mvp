import { Card, Empty, Notice, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnNavy, input, td, th } from "@/lib/ui";
import { saveAttendance } from "../actions";

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ classId?: string; date?: string; msg?: string }> }) {
  const { classId, date: d, msg } = await searchParams;
  const { orgId } = await requireSchool("attendance");
  const date = d || new Date().toISOString().slice(0, 10);
  const classes = await prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } });
  const students = classId
    ? await prisma.student.findMany({
        where: { organizationId: orgId, classId, status: "ACTIVE" },
        include: { attendance: { where: { date: new Date(date) } } },
        orderBy: { lastName: "asc" },
      })
    : [];
  const summary = classId
    ? await prisma.attendance.groupBy({
        by: ["studentId", "status"],
        where: { organizationId: orgId, student: { classId, status: "ACTIVE" } },
        _count: { _all: true },
      })
    : [];
  const n = (id: string, st: string) => summary.find((x) => x.studentId === id && x.status === st)?._count._all ?? 0;

  return (
    <>
      <PageHeader title="Attendance" subtitle="Pick a class and a date, mark each student, then save." />
      <Notice msg={msg} />
      <form className="mb-6 flex max-w-xl flex-wrap gap-2">
        <select name="classId" defaultValue={classId} required className={`${input} flex-1`}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="date" name="date" defaultValue={date} className={`${input} w-auto`} />
        <button className={btnNavy}>Open</button>
      </form>
      {classId && (
        <>
          <Card title={`Register for ${date}`}>
            {students.length === 0 ? (
              <Empty>No active students in this class.</Empty>
            ) : (
              <form action={saveAttendance}>
                <input type="hidden" name="classId" value={classId} />
                <input type="hidden" name="date" value={date} />
                <table className="mb-4 w-full">
                  <thead><tr><th className={th}>Student</th><th className={th}>Status</th></tr></thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className={td}>{s.lastName} {s.firstName}</td>
                        <td className={td}>
                          <select name={`status_${s.id}`} defaultValue={s.attendance[0]?.status ?? "PRESENT"} className={`${input} w-40`}>
                            <option value="PRESENT">Present</option><option value="LATE">Late</option><option value="ABSENT">Absent</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button className={btn}>Save attendance</button>
              </form>
            )}
          </Card>
          {students.length > 0 && (
            <Card title="Totals so far" className="mt-6">
              <table className="w-full">
                <thead><tr><th className={th}>Student</th><th className={th}>Present</th><th className={th}>Late</th><th className={th}>Absent</th></tr></thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className={td}>{s.lastName} {s.firstName}</td>
                      <td className={td}>{n(s.id, "PRESENT")}</td><td className={td}>{n(s.id, "LATE")}</td>
                      <td className={`${td} ${n(s.id, "ABSENT") > 5 ? "font-semibold text-red-700" : ""}`}>{n(s.id, "ABSENT")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </>
  );
}
