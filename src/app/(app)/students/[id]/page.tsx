import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, Notice, PageHeader } from "@/components/ui";
import { fmtDate, naira, ordinal } from "@/lib/grade";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { classTotals, positionOf } from "@/lib/results";
import { requireSchool } from "@/lib/session";
import { btn, btnDanger, btnGhost, input, label } from "@/lib/ui";
import { deleteStudent, updateStudent } from "../../actions";

export default async function StudentProfile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { id } = await params;
  const { msg } = await searchParams;
  const { orgId, term, role } = await requireSchool("students:view");
  const student = await prisma.student.findFirst({ where: { id, organizationId: orgId }, include: { schoolClass: true } });
  if (!student) notFound();

  const [classes, att, fee, paid, scores, totals] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.attendance.groupBy({ by: ["status"], where: { studentId: id }, _count: { _all: true } }),
    prisma.classFee.findUnique({ where: { classId_termId: { classId: student.classId, termId: term.id } } }),
    prisma.payment.aggregate({ where: { studentId: id, termId: term.id }, _sum: { amount: true } }),
    prisma.score.findMany({ where: { studentId: id, termId: term.id } }),
    classTotals(orgId, term.id, student.classId),
  ]);
  const days = (st: string) => att.find((a) => a.status === st)?._count._all ?? 0;
  const marked = days("PRESENT") + days("LATE") + days("ABSENT");
  const rate = marked ? Math.round(((days("PRESENT") + days("LATE")) / marked) * 100) : null;
  const balance = Math.max(0, (fee?.amount ?? 0) - (paid._sum.amount ?? 0));
  const avg = scores.length ? scores.reduce((a, s) => a + s.ca + s.exam, 0) / scores.length : null;
  const rank = positionOf(totals, id);
  const canEdit = can(role, "students");

  const facts: [string, string][] = [
    ["Attendance", rate === null ? "Not recorded" : `${rate}% present`],
    ["Average this term", avg === null ? "No scores yet" : avg.toFixed(1)],
    ["Class position", rank ? `${ordinal(rank.position)} of ${rank.outOf}` : "-"],
    ["Fee balance", fee ? naira(balance) : "No fee set"],
  ];

  return (
    <>
      <PageHeader title={`${student.lastName} ${student.firstName}`} subtitle={`${student.schoolClass.name}, admission no. ${student.admissionNo}`}>
        <Link className={btnGhost} href={`/students/${id}/report`}>Report card</Link>
      </PageHeader>
      <Notice msg={msg} />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{k}</p>
            <p className="mt-1 text-lg font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <Card title="Details" action={<span className="flex items-center gap-2"><Avatar first={student.firstName} last={student.lastName} /><Badge tone={student.status === "ACTIVE" ? "teal" : "slate"}>{student.status.toLowerCase()}</Badge></span>}>
        {canEdit ? (
          <form action={updateStudent} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="studentId" value={id} />
            <div><label className={label}>First name</label><input name="firstName" defaultValue={student.firstName} required className={input} /></div>
            <div><label className={label}>Last name</label><input name="lastName" defaultValue={student.lastName} required className={input} /></div>
            <div><label className={label}>Class</label>
              <select name="classId" defaultValue={student.classId} className={input}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className={label}>Status</label>
              <select name="status" defaultValue={student.status} className={input}><option value="ACTIVE">Active</option><option value="WITHDRAWN">Withdrawn</option><option value="GRADUATED">Graduated</option></select></div>
            <div><label className={label}>Gender</label>
              <select name="gender" defaultValue={student.gender ?? ""} className={input}><option value="">Not stated</option><option>Female</option><option>Male</option></select></div>
            <div><label className={label}>Date of birth</label><input type="date" name="dob" defaultValue={student.dateOfBirth?.toISOString().slice(0, 10) ?? ""} className={input} /></div>
            <div><label className={label}>Parent or guardian name</label><input name="guardianName" defaultValue={student.guardianName ?? ""} className={input} /></div>
            <div><label className={label}>Parent or guardian phone</label><input name="guardianPhone" defaultValue={student.guardianPhone ?? ""} className={input} /></div>
            <div className="md:col-span-2"><label className={label}>Parent or guardian email</label><input type="email" name="guardianEmail" defaultValue={student.guardianEmail ?? ""} className={input} /></div>
            <div className="md:col-span-2"><button className={btn}>Save changes</button></div>
          </form>
        ) : (
          <dl className="grid gap-3 text-sm md:grid-cols-2">
            <div><dt className="text-slate-500">Guardian</dt><dd>{student.guardianName ?? "-"}</dd></div>
            <div><dt className="text-slate-500">Phone</dt><dd>{student.guardianPhone ?? "-"}</dd></div>
            <div><dt className="text-slate-500">Date of birth</dt><dd>{student.dateOfBirth ? fmtDate(student.dateOfBirth) : "-"}</dd></div>
          </dl>
        )}
      </Card>

      {canEdit && (
        <form action={deleteStudent} className="mt-6">
          <input type="hidden" name="studentId" value={id} />
          <p className="mb-2 text-sm text-slate-600">Deleting removes this student&apos;s attendance, scores and payments permanently. To keep records, set the status to Withdrawn or Graduated instead.</p>
          <button className={btnDanger}>Delete student</button>
        </form>
      )}
    </>
  );
}
