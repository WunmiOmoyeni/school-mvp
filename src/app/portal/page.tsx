import { gradeFor, naira } from "@/lib/grade";
import { requirePortal } from "@/lib/portal";
import { prisma } from "@/lib/prisma";
import { card, td, th } from "@/lib/ui";
import { portalLogout } from "./actions";

const label = { PRESENT: "Present", LATE: "Late", ABSENT: "Absent" } as const;

export default async function PortalHome() {
  const session = await requirePortal();
  const s = session.student;
  const isParent = session.role === "PARENT";

  const school = await prisma.organization.findUnique({ where: { id: s.organizationId } });
  const term = await prisma.term.findFirst({ where: { organizationId: s.organizationId, isCurrent: true } });

  const scores =
    term?.resultsPublished
      ? await prisma.score.findMany({
          where: { studentId: s.id, termId: term.id },
          include: { subject: true },
          orderBy: { subject: { name: "asc" } },
        })
      : [];
  const att = await prisma.attendance.groupBy({ by: ["status"], where: { studentId: s.id }, _count: { _all: true } });
  const recent = await prisma.attendance.findMany({ where: { studentId: s.id }, orderBy: { date: "desc" }, take: 10 });
  const fee = isParent && term ? await prisma.classFee.findUnique({ where: { classId_termId: { classId: s.classId, termId: term.id } } }) : null;
  const payments = isParent && term ? await prisma.payment.findMany({ where: { studentId: s.id, termId: term.id }, orderBy: { paidAt: "desc" } }) : [];

  const totals = scores.map((x) => x.ca + x.exam);
  const sum = totals.reduce((a, b) => a + b, 0);
  const avg = totals.length ? sum / totals.length : 0;
  const days = (st: string) => att.find((a) => a.status === st)?._count._all ?? 0;
  const paid = payments.reduce((a, p) => a + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">{school?.name}</p>
          <h1 className="text-xl font-semibold">{s.firstName} {s.lastName}</h1>
          <p className="text-sm text-stone-500">
            {s.schoolClass.name}, {s.admissionNo}{term ? `, ${term.name} ${term.session}` : ""}
          </p>
        </div>
        <form action={portalLogout} className="no-print"><button className="text-sm underline">Sign out</button></form>
      </div>

      <section className={card}>
        <h2 className="mb-2 font-medium">Results</h2>
        {!term?.resultsPublished ? (
          <p className="text-sm text-stone-500">Results for this term haven&apos;t been released yet. Check back after your school publishes them.</p>
        ) : scores.length === 0 ? (
          <p className="text-sm text-stone-500">No results have been entered for this term yet.</p>
        ) : (
          <>
            <table className="w-full">
              <thead><tr><th className={th}>Subject</th><th className={th}>CA /40</th><th className={th}>Exam /60</th><th className={th}>Total</th><th className={th}>Grade</th></tr></thead>
              <tbody>
                {scores.map((x) => {
                  const t = x.ca + x.exam;
                  return (
                    <tr key={x.id} className="border-t border-stone-100">
                      <td className={td}>{x.subject.name}</td><td className={td}>{x.ca}</td><td className={td}>{x.exam}</td>
                      <td className={td}>{t}</td><td className={td}>{gradeFor(t).grade}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-3 text-sm">Total: <b>{sum}</b> &nbsp; Average: <b>{avg.toFixed(1)}</b></p>
          </>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-2 font-medium">Attendance</h2>
        <p className="mb-3 text-sm">{days("PRESENT")} present, {days("LATE")} late, {days("ABSENT")} absent</p>
        {recent.length === 0 ? (
          <p className="text-sm text-stone-500">No attendance has been recorded yet.</p>
        ) : (
          <ul className="text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex justify-between border-t border-stone-100 py-1.5">
                <span>{r.date.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</span>
                <span>{label[r.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isParent && (
        <section className={card}>
          <h2 className="mb-2 font-medium">School fees</h2>
          {!fee ? (
            <p className="text-sm text-stone-500">The school hasn&apos;t set a fee for this term yet.</p>
          ) : (
            <>
              <p className="text-sm">Fee: <b>{naira(fee.amount)}</b> &nbsp; Paid: <b>{naira(paid)}</b> &nbsp; Balance: <b>{naira(Math.max(0, fee.amount - paid))}</b></p>
              {payments.length > 0 && (
                <ul className="mt-3 text-sm">
                  {payments.map((p) => (
                    <li key={p.id} className="flex justify-between border-t border-stone-100 py-1.5">
                      <span>{p.paidAt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })} ({p.method})</span>
                      <span>{naira(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
