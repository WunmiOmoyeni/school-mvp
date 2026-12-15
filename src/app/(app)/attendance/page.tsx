import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, card, input, td, th } from "@/lib/ui";
import { saveAttendance } from "../actions";

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ classId?: string; date?: string }> }) {
  const { classId, date: d } = await searchParams;
  const { orgId } = await requireSchool();
  const date = d || new Date().toISOString().slice(0, 10);
  const classes = await prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } });
  const students = classId
    ? await prisma.student.findMany({
        where: { organizationId: orgId, classId },
        include: { attendance: { where: { date: new Date(date) } } },
        orderBy: { lastName: "asc" },
      })
    : [];
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Attendance</h1>
      <form className="mb-6 flex max-w-lg gap-2">
        <select name="classId" defaultValue={classId} required className={input}>
          <option value="">Choose a class</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="date" name="date" defaultValue={date} className={input} />
        <button className={btn}>Open</button>
      </form>
      {classId && (
        <form action={saveAttendance} className={card}>
          <input type="hidden" name="classId" value={classId} />
          <input type="hidden" name="date" value={date} />
          <table className="mb-4 w-full">
            <thead><tr><th className={th}>Student</th><th className={th}>Status</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-t border-stone-100">
                  <td className={td}>{s.lastName} {s.firstName}</td>
                  <td className={td}>
                    <select name={`status_${s.id}`} defaultValue={s.attendance[0]?.status ?? "PRESENT"} className={input}>
                      <option value="PRESENT">Present</option>
                      <option value="LATE">Late</option>
                      <option value="ABSENT">Absent</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length === 0 ? <p className="text-sm text-stone-500">No students in this class yet.</p> : <button className={btn}>Save attendance</button>}
        </form>
      )}
    </>
  );
}
