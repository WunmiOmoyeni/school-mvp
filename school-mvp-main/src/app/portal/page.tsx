import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { ReportCard } from "@/components/report-card";
import { TimetableGrid } from "@/components/timetable-grid";
import { Badge, Card, Empty } from "@/components/ui";
import { fmtDate, naira } from "@/lib/grade";
import { requirePortal } from "@/lib/portal";
import { prisma } from "@/lib/prisma";
import { getReport } from "@/lib/report";
import { btnGhost } from "@/lib/ui";
import { portalLogout } from "./actions";

const label = { PRESENT: "Present", LATE: "Late", ABSENT: "Absent" } as const;

export default async function PortalHome({ searchParams }: { searchParams: Promise<{ term?: string }> }) {
  const { term: termParam } = await searchParams;
  const session = await requirePortal();
  const s = session.student;
  const orgId = s.organizationId;
  const isParent = session.role === "PARENT";

  const [school, current, published, att, recent, notices, slots] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId } }),
    prisma.term.findFirst({ where: { organizationId: orgId, isCurrent: true } }),
    prisma.term.findMany({ where: { organizationId: orgId, resultsPublished: true }, orderBy: { createdAt: "desc" } }),
    prisma.attendance.groupBy({ by: ["status"], where: { studentId: s.id }, _count: { _all: true } }),
    prisma.attendance.findMany({ where: { studentId: s.id }, orderBy: { date: "desc" }, take: 10 }),
    prisma.announcement.findMany({
      where: { organizationId: orgId, audience: { in: ["ALL", isParent ? "PARENTS" : "STUDENTS"] } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.timetableSlot.findMany({ where: { classId: s.classId }, include: { subject: true } }),
  ]);

  const chosen = published.find((t) => t.id === termParam) ?? published[0];
  const report = chosen ? await getReport(orgId, s.id, chosen.id) : null;
  const fee = isParent && current ? await prisma.classFee.findUnique({ where: { classId_termId: { classId: s.classId, termId: current.id } } }) : null;
  const payments = isParent && current ? await prisma.payment.findMany({ where: { studentId: s.id, termId: current.id }, orderBy: { paidAt: "desc" } }) : [];
  const paid = payments.reduce((a, p) => a + p.amount, 0);
  const owing = fee ? Math.max(0, fee.amount - paid) : 0;
  const days = (st: string) => att.find((a) => a.status === st)?._count._all ?? 0;

  return (
    <div className="space-y-6">
      <div className="no-print flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{school?.name}</p>
          <h1 className="text-2xl font-bold">{s.firstName} {s.lastName}</h1>
          <p className="text-sm text-slate-600">{s.schoolClass.name}, admission no. {s.admissionNo}</p>
        </div>
        <form action={portalLogout}><button className={btnGhost}>Sign out</button></form>
      </div>

      {notices.length > 0 && (
        <Card title="Notices" className="no-print">
          <ul className="divide-y divide-slate-100">
            {notices.map((n) => (
              <li key={n.id} className="py-3">
                <p className="font-medium">{n.title}</p>
                <p className="text-xs text-slate-500">{fmtDate(n.createdAt)}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{n.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section>
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Results</h2>
          <div className="flex flex-wrap items-center gap-2">
            {published.map((t) => (
              <Link key={t.id} href={`/portal?term=${t.id}`} className={`rounded-full px-3 py-1 text-sm ${t.id === chosen?.id ? "bg-navy-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
                {t.name} {t.session}
              </Link>
            ))}
            {report && <PrintButton className={btnGhost} label="Print" />}
          </div>
        </div>
        {report ? (
          <ReportCard r={report} owing={isParent ? owing : undefined} />
        ) : (
          <Empty>Results haven&apos;t been released yet. Check back after your school publishes them.</Empty>
        )}
      </section>

      <Card title="Attendance" className="no-print">
        <p className="mb-3 flex flex-wrap gap-2 text-sm">
          <Badge tone="teal">{days("PRESENT")} present</Badge><Badge tone="amber">{days("LATE")} late</Badge><Badge tone="red">{days("ABSENT")} absent</Badge>
        </p>
        {recent.length === 0 ? (
          <Empty>No attendance has been recorded yet.</Empty>
        ) : (
          <ul className="text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex justify-between border-t border-slate-100 py-1.5">
                <span>{fmtDate(r.date, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</span>
                <span>{label[r.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Class timetable" className="no-print"><TimetableGrid slots={slots} /></Card>

      {isParent && (
        <Card title={`School fees${current ? `, ${current.name} ${current.session}` : ""}`} className="no-print">
          {!fee ? (
            <Empty>The school hasn&apos;t set a fee for this term yet.</Empty>
          ) : (
            <>
              <p className="text-sm">Fee <b>{naira(fee.amount)}</b>, paid <b>{naira(paid)}</b>, balance <b className={owing > 0 ? "text-amber-700" : "text-teal-700"}>{naira(owing)}</b></p>
              {payments.length > 0 && (
                <ul className="mt-3 text-sm">
                  {payments.map((p) => (
                    <li key={p.id} className="flex justify-between border-t border-slate-100 py-1.5">
                      <span>{fmtDate(p.paidAt)} ({p.method})</span><span>{naira(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  );
}
