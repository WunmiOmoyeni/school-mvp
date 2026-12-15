import { prisma } from "@/lib/prisma";
import { naira } from "@/lib/grade";
import { requireSchool } from "@/lib/session";
import { card } from "@/lib/ui";

export default async function Dashboard() {
  const { orgId, term } = await requireSchool();
  const today = new Date(new Date().toISOString().slice(0, 10));
  const [students, classes, present, absent, paid] = await Promise.all([
    prisma.student.count({ where: { organizationId: orgId } }),
    prisma.schoolClass.count({ where: { organizationId: orgId } }),
    prisma.attendance.count({ where: { organizationId: orgId, date: today, status: { not: "ABSENT" } } }),
    prisma.attendance.count({ where: { organizationId: orgId, date: today, status: "ABSENT" } }),
    prisma.payment.aggregate({ where: { organizationId: orgId, termId: term.id }, _sum: { amount: true } }),
  ]);
  const stats = [
    ["Students", String(students)],
    ["Classes", String(classes)],
    ["In school today", String(present)],
    ["Absent today", String(absent)],
    ["Fees collected this term", naira(paid._sum.amount ?? 0)],
  ];
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Today at a glance</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className={card}>
            <p className="text-xs text-stone-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      {classes === 0 && <p className="mt-6 text-sm text-stone-600">Start by adding your classes, then your students.</p>}
    </>
  );
}
