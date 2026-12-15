import Link from "next/link";
import { Avatar, Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnGhost, btnNavy, input, td, th } from "@/lib/ui";

type SP = { q?: string; classId?: string; status?: string; msg?: string };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { q, classId, status = "ACTIVE", msg } = await searchParams;
  const { orgId, role } = await requireSchool("students:view");
  const [classes, students] = await Promise.all([
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.student.findMany({
      where: {
        organizationId: orgId,
        ...(status !== "ALL" ? { status } : {}),
        ...(classId ? { classId } : {}),
        ...(q
          ? { OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { admissionNo: { contains: q, mode: "insensitive" } },
            ] }
          : {}),
      },
      include: { schoolClass: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 300,
    }),
  ]);
  const canEdit = can(role, "students");

  return (
    <>
      <PageHeader title="Students" subtitle={`${students.length} shown`}>
        {canEdit && (
          <>
            <Link href="/students/import" className={btnGhost}>Import CSV</Link>
            <Link href="/students/new" className={btn}>Enrol student</Link>
          </>
        )}
      </PageHeader>
      <Notice msg={msg} />
      <form className="no-print mb-4 grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto]">
        <input name="q" defaultValue={q} placeholder="Search by name or admission number" className={input} />
        <select name="classId" defaultValue={classId ?? ""} className={input}>
          <option value="">All classes</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={status} className={input}>
          <option value="ACTIVE">Active</option>
          <option value="WITHDRAWN">Withdrawn</option>
          <option value="GRADUATED">Graduated</option>
          <option value="ALL">All</option>
        </select>
        <button className={btnNavy}>Filter</button>
      </form>
      <Card>
        {students.length === 0 ? (
          <Empty>{classes.length === 0 ? "Add a class under Academics, then enrol students." : "No students match."}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className={th}>Name</th><th className={th}>Admission no.</th><th className={th}>Class</th><th className={th}>Guardian</th><th className={th}>Status</th></tr></thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className={td}>
                      <Link href={`/students/${s.id}`} className="flex items-center gap-3 font-medium hover:text-teal-700">
                        <Avatar first={s.firstName} last={s.lastName} />{s.lastName} {s.firstName}
                      </Link>
                    </td>
                    <td className={td}>{s.admissionNo}</td>
                    <td className={td}>{s.schoolClass.name}</td>
                    <td className={td}>{s.guardianName ?? "-"}<span className="block text-xs text-slate-500">{s.guardianPhone}</span></td>
                    <td className={td}><Badge tone={s.status === "ACTIVE" ? "teal" : "slate"}>{s.status.charAt(0) + s.status.slice(1).toLowerCase()}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
