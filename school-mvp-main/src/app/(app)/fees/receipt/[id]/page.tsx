import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { fmtDate, naira } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnGhost } from "@/lib/ui";

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { orgId, school } = await requireSchool("fees");
  const p = await prisma.payment.findFirst({
    where: { id, organizationId: orgId },
    include: { student: { include: { schoolClass: true } }, term: true },
  });
  if (!p) notFound();
  const [profile, fee, paid] = await Promise.all([
    prisma.schoolProfile.findUnique({ where: { organizationId: orgId } }),
    prisma.classFee.findUnique({ where: { classId_termId: { classId: p.student.classId, termId: p.termId } } }),
    prisma.payment.aggregate({ where: { studentId: p.studentId, termId: p.termId }, _sum: { amount: true } }),
  ]);
  const totalPaid = paid._sum.amount ?? 0;
  const rows: [string, string][] = [
    ["Received from", `${p.student.lastName} ${p.student.firstName} (${p.student.schoolClass.name}, ${p.student.admissionNo})`],
    ["For", `School fees, ${p.term.name} ${p.term.session}`],
    ["Method", p.method],
    ...(p.note ? ([["Note", p.note]] as [string, string][]) : []),
    ["Total paid this term", naira(totalPaid)],
    ["Balance", fee ? naira(Math.max(0, fee.amount - totalPaid)) : "No fee set"],
  ];

  return (
    <>
      <PageHeader title="Receipt">
        <PrintButton className={btn} />
        <a href="/fees" className={btnGhost}>Back to fees</a>
      </PageHeader>
      <article className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 print:border-0">
        <header className="mb-6 border-b border-slate-200 pb-4">
          <h2 className="text-xl font-bold">{school.name}</h2>
          <p className="text-sm text-slate-600">{[profile?.address, profile?.phone].filter(Boolean).join(" | ")}</p>
        </header>
        <div className="mb-6 flex items-end justify-between">
          <div><p className="text-sm text-slate-500">Receipt</p><p className="font-semibold">{p.receiptNo || p.id}</p></div>
          <p className="text-sm">{fmtDate(p.paidAt)}</p>
        </div>
        <p className="mb-6 rounded-lg bg-teal-50 px-4 py-3 text-2xl font-bold text-teal-800">{naira(p.amount)}</p>
        <dl className="space-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2"><dt className="text-slate-500">{k}</dt><dd className="text-right">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-6 text-xs text-slate-500">Received by {p.recordedBy ?? "the school office"}.</p>
      </article>
    </>
  );
}
