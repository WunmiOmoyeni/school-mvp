import Link from "next/link";
import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import { fmtDate, naira } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnGhost, btnNavy, input, label, link, td, th } from "@/lib/ui";
import { deletePayment, recordPayment, setClassFee } from "../actions";

export default async function FeesPage({ searchParams }: { searchParams: Promise<{ classId?: string; filter?: string; msg?: string }> }) {
  const { classId, filter, msg } = await searchParams;
  const { orgId, term } = await requireSchool("fees");
  const [classes, fees, students, paid, recent] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.classFee.findMany({ where: { organizationId: orgId, termId: term.id } }),
    prisma.student.findMany({ where: { organizationId: orgId, status: "ACTIVE" }, include: { schoolClass: true }, orderBy: { lastName: "asc" } }),
    prisma.payment.groupBy({ by: ["studentId"], where: { organizationId: orgId, termId: term.id }, _sum: { amount: true } }),
    prisma.payment.findMany({ where: { organizationId: orgId, termId: term.id }, include: { student: true }, orderBy: { paidAt: "desc" }, take: 15 }),
  ]);
  const feeOf = (cid: string) => fees.find((f) => f.classId === cid)?.amount ?? 0;
  const paidBy = (id: string) => paid.find((p) => p.studentId === id)?._sum.amount ?? 0;

  const ledger = students
    .filter((s) => !classId || s.classId === classId)
    .map((s) => ({ s, fee: feeOf(s.classId), paid: paidBy(s.id) }))
    .map((r) => ({ ...r, balance: Math.max(0, r.fee - r.paid) }))
    .filter((r) => filter !== "owing" || r.balance > 0);
  const totals = ledger.reduce((a, r) => ({ fee: a.fee + r.fee, paid: a.paid + r.paid, balance: a.balance + r.balance }), { fee: 0, paid: 0, balance: 0 });

  return (
    <>
      <PageHeader title="Fees" subtitle={`${term.name} ${term.session}. Fee amounts are per student, per term.`} />
      <Notice msg={msg} />

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title="Record a payment">
          {students.length === 0 ? (
            <Empty>Enrol students first.</Empty>
          ) : (
            <form action={recordPayment} className="space-y-3">
              <div><label className={label}>Student</label>
                <select name="studentId" required className={input}>
                  {classes.map((c) => (
                    <optgroup key={c.id} label={c.name}>
                      {students.filter((s) => s.classId === c.id).map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.admissionNo})</option>)}
                    </optgroup>
                  ))}
                </select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={label}>Amount (₦)</label><input type="number" min={1} name="amount" required className={input} /></div>
                <div><label className={label}>Method</label>
                  <select name="method" className={input}><option value="cash">Cash</option><option value="transfer">Bank transfer</option><option value="pos">POS</option></select></div>
              </div>
              <div><label className={label}>Note (optional)</label><input name="note" placeholder="e.g. first instalment" className={input} /></div>
              <button className={btn}>Save and open receipt</button>
            </form>
          )}
        </Card>

        <Card title="Fee per class">
          <div className="space-y-2">
            {classes.map((c) => (
              <form key={c.id} action={setClassFee} className="flex items-center gap-2">
                <input type="hidden" name="classId" value={c.id} />
                <span className="w-24 shrink-0 text-sm">{c.name}</span>
                <input type="number" min={0} name="amount" defaultValue={feeOf(c.id)} className={input} />
                <button className={btnGhost}>Save</button>
              </form>
            ))}
            {classes.length === 0 && <Empty>Add classes first.</Empty>}
          </div>
        </Card>
      </div>

      <Card title="Who has paid" className="mb-6">
        <form className="mb-4 flex flex-wrap gap-2">
          <select name="classId" defaultValue={classId ?? ""} className={`${input} w-auto`}>
            <option value="">All classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select name="filter" defaultValue={filter ?? ""} className={`${input} w-auto`}>
            <option value="">Everyone</option><option value="owing">Only those owing</option>
          </select>
          <button className={btnNavy}>Filter</button>
        </form>
        <p className="mb-3 text-sm text-slate-600">
          Expected <b>{naira(totals.fee)}</b>, collected <b>{naira(totals.paid)}</b>, outstanding <b className="text-amber-700">{naira(totals.balance)}</b>
        </p>
        {ledger.length === 0 ? (
          <Empty>No students to show.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className={th}>Student</th><th className={th}>Class</th><th className={th}>Fee</th><th className={th}>Paid</th><th className={th}>Balance</th><th className={th}>Status</th></tr></thead>
              <tbody>
                {ledger.map(({ s, fee, paid: p, balance }) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className={td}><Link className={link} href={`/students/${s.id}`}>{s.lastName} {s.firstName}</Link></td>
                    <td className={td}>{s.schoolClass.name}</td>
                    <td className={td}>{naira(fee)}</td><td className={td}>{naira(p)}</td><td className={td}>{naira(balance)}</td>
                    <td className={td}>{fee === 0 ? <Badge>No fee set</Badge> : balance === 0 ? <Badge tone="teal">Paid up</Badge> : p > 0 ? <Badge tone="amber">Part paid</Badge> : <Badge tone="red">Owing</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Recent payments">
        {recent.length === 0 ? (
          <Empty>No payments yet this term.</Empty>
        ) : (
          <table className="w-full">
            <thead><tr><th className={th}>Date</th><th className={th}>Student</th><th className={th}>Amount</th><th className={th}>Receipt</th><th /></tr></thead>
            <tbody>
              {recent.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className={td}>{fmtDate(p.paidAt)}</td>
                  <td className={td}>{p.student.lastName} {p.student.firstName}</td>
                  <td className={td}>{naira(p.amount)}</td>
                  <td className={td}><Link className={link} href={`/fees/receipt/${p.id}`}>{p.receiptNo || "View"}</Link></td>
                  <td className={td}>
                    <form action={deletePayment}><input type="hidden" name="paymentId" value={p.id} /><button className="text-xs text-red-700 hover:underline">Delete</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
