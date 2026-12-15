import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, card, input, td, th } from "@/lib/ui";
import { createStudent } from "../actions";

export default async function StudentsPage() {
  const { orgId } = await requireSchool();
  const [classes, students] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.student.findMany({
      where: { organizationId: orgId },
      include: { schoolClass: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
  ]);
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Students</h1>
      {classes.length === 0 ? (
        <p className="mb-6 text-sm text-stone-600">Add a class first, then you can enrol students.</p>
      ) : (
        <form action={createStudent} className={`${card} mb-6 grid gap-2 md:grid-cols-3`}>
          <input name="admissionNo" placeholder="Admission no." required className={input} />
          <input name="firstName" placeholder="First name" required className={input} />
          <input name="lastName" placeholder="Last name" required className={input} />
          <select name="classId" required className={input}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input name="guardianName" placeholder="Parent/guardian name" className={input} />
          <input name="guardianPhone" placeholder="Parent/guardian phone" className={input} />
          <input name="guardianEmail" type="email" placeholder="Parent/guardian email" className={input} />
          <button className={`${btn} md:col-span-2`}>Enrol student</button>
        </form>
      )}
      <div className={card}>
        <table className="w-full">
          <thead><tr><th className={th}>Adm. no.</th><th className={th}>Name</th><th className={th}>Class</th><th className={th}>Guardian</th></tr></thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-t border-stone-100">
                <td className={td}>{s.admissionNo}</td>
                <td className={td}><Link className="underline" href={`/students/${s.id}`}>{s.lastName} {s.firstName}</Link></td>
                <td className={td}>{s.schoolClass.name}</td>
                <td className={td}>{s.guardianName ?? "-"} {s.guardianPhone ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && <p className="py-4 text-sm text-stone-500">No students enrolled yet.</p>}
      </div>
    </>
  );
}
