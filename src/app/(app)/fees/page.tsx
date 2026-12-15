import Link from "next/link";
import { naira } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, card, input, td, th } from "@/lib/ui";
import { recordPayment, setClassFee } from "../actions";

export default async function FeesPage() {
  const { orgId, term } = await requireSchool();
  const [classes, fees, students, paid] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.classFee.findMany({ where: { organizationId: orgId, termId: term.id } }),
    prisma.student.findMany({ where: { organizationId: orgId }, include: { schoolClass: true }, orderBy: { lastName: "asc" } }),
    prisma.payment.groupBy({ by: ["studentId"], where: { organizationId: orgId, termId: term.id }, _sum: { amount: true } }),
  ]);
  const feeOf = (classId: string) => fees.find((f) => f.classId === classId)?.amount ?? 0;
  const paidBy = (id: string) => paid.find((p) => p.studentId === id)?._sum.amount ?? 0;

  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Fees, {term.name}</h1>
      <div className={`${card} mb-6`}>
        <h2 className="mb-2 text-sm font-medium">Fee per class</h2>
        <div className="space-y-2">
          {classes.map((c) => (
            <form key={c.id} action={setClassFee} className="flex max-w-md items-center gap-2">
              <input type="hidden" name="classId" value={c.id} />
              <span className="w-28 text-sm">{c.name}</span>
              <input type="number" min={0} name="amount" defaultValue={feeOf(c.id)} className={input} />
              <button className={btn}>Save</button>
            </form>
          ))}
          {classes.length === 0 && <p className="text-sm text-stone-500">Add classes first.</p>}
        </div>
      </div>
      <div className={card}>
        <table className="w-full">
          <thead><tr><th className={th}>Student</th><th className={th}>Class</th><th className={th}>Fee</th><th className={th}>Paid</th><th className={th}>Balance</th><th className={th}>Record payment</th></tr></thead>
          <tbody>
            {students.map((s) => {
              const fee = feeOf(s.classId);
              const p = paidBy(s.id);
              return (
                <tr key={s.id} className="border-t border-stone-100">
                  <td className={td}><Link className="underline" href={`/students/${s.id}`}>{s.lastName} {s.firstName}</Link></td>
                  <td className={td}>{s.schoolClass.name}</td>
                  <td className={td}>{naira(fee)}</td>
                  <td className={td}>{naira(p)}</td>
                  <td className={td}>{naira(Math.max(0, fee - p))}</td>
                  <td className={td}>
                    <form action={recordPayment} className="flex gap-1">
                      <input type="hidden" name="studentId" value={s.id} />
                      <input type="number" min={1} name="amount" placeholder="₦" required className={`${input} w-28`} />
                      <select name="method" className={`${input} w-28`}>
                        <option value="cash">Cash</option>
                        <option value="transfer">Transfer</option>
                        <option value="pos">POS</option>
                      </select>
                      <button className={btn}>Add</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {students.length === 0 && <p className="py-4 text-sm text-stone-500">No students yet.</p>}
      </div>
    </>
  );
}
