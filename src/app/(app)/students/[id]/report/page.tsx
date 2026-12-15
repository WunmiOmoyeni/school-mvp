import { notFound } from "next/navigation";
import { ReportCard } from "@/components/report-card";
import { Card, Notice, PageHeader } from "@/components/ui";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getReport } from "@/lib/report";
import { requireSchool } from "@/lib/session";
import { btn, btnGhost, input, label } from "@/lib/ui";
import { saveRemarks } from "../../../actions";
import { PrintButton } from "@/components/print-button";

export default async function ReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ term?: string; msg?: string }> }) {
  const { id } = await params;
  const { term: termParam, msg } = await searchParams;
  const { orgId, term: current, role } = await requireSchool("students:view");
  const termId = termParam ?? current.id;
  const [report, terms, fee, paid] = await Promise.all([
    getReport(orgId, id, termId),
    prisma.term.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" } }),
    prisma.student.findFirst({ where: { id, organizationId: orgId } }).then((s) =>
      s ? prisma.classFee.findUnique({ where: { classId_termId: { classId: s.classId, termId } } }) : null,
    ),
    prisma.payment.aggregate({ where: { studentId: id, termId }, _sum: { amount: true } }),
  ]);
  if (!report) notFound();
  const owing = Math.max(0, (fee?.amount ?? 0) - (paid._sum.amount ?? 0));

  return (
    <>
      <PageHeader title="Report card" subtitle="Use Print to save a PDF or print on paper.">
        <PrintButton className={btn} />
        <a className={btnGhost} href={`/students/${id}`}>Back to student</a>
      </PageHeader>
      <Notice msg={msg} />
      <form className="no-print mb-4 flex max-w-sm gap-2">
        <select name="term" defaultValue={termId} className={input}>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.session}</option>)}
        </select>
        <button className={btnGhost}>View</button>
      </form>
      <ReportCard r={report} owing={owing} />
      {can(role, "results") && (
        <Card title="Remarks" className="no-print mx-auto mt-6 max-w-3xl">
          <form action={saveRemarks} className="space-y-3">
            <input type="hidden" name="studentId" value={id} />
            <input type="hidden" name="termId" value={termId} />
            <div><label className={label}>Class teacher&apos;s remark</label><textarea name="teacher" rows={2} defaultValue={report.remark?.teacher ?? ""} className={input} /></div>
            <div><label className={label}>Principal&apos;s remark</label><textarea name="principal" rows={2} defaultValue={report.remark?.principal ?? ""} className={input} /></div>
            <button className={btn}>Save remarks</button>
          </form>
        </Card>
      )}
    </>
  );
}
