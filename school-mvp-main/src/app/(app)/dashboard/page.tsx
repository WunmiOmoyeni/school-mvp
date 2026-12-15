import Link from "next/link";
import { Avatar, Badge, Card, Empty, Notice, PageHeader, Progress } from "@/components/ui";
import { fmtDate, naira } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { link } from "@/lib/ui";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const { orgId, term, user, school } = await requireSchool();
  const today = new Date(new Date().toISOString().slice(0, 10));

  const [students, classes, attToday, fees, collected, recent, notices, staff] = await Promise.all([
    prisma.student.findMany({ where: { organizationId: orgId, status: "ACTIVE" }, select: { classId: true } }),
    prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.attendance.groupBy({ by: ["status"], where: { organizationId: orgId, date: today }, _count: { _all: true } }),
    prisma.classFee.findMany({ where: { organizationId: orgId, termId: term.id } }),
    prisma.payment.aggregate({ where: { organizationId: orgId, termId: term.id }, _sum: { amount: true } }),
    prisma.payment.findMany({
      where: { organizationId: orgId, termId: term.id },
      include: { student: true },
      orderBy: { paidAt: "desc" },
      take: 5,
    }),
    prisma.announcement.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.member.count({ where: { organizationId: orgId } }),
  ]);

  const feeOf = new Map(fees.map((f) => [f.classId, f.amount]));
  const expected = students.reduce((a, s) => a + (feeOf.get(s.classId) ?? 0), 0);
  const paid = collected._sum.amount ?? 0;
  const pct = expected > 0 ? (paid / expected) * 100 : 0;
  const count = (st: string) => attToday.find((a) => a.status === st)?._count._all ?? 0;
  const marked = count("PRESENT") + count("LATE") + count("ABSENT");
  const inSchool = count("PRESENT") + count("LATE");
  const perClass = classes.map((c) => ({ name: c.name, n: students.filter((s) => s.classId === c.id).length }));
  const biggest = Math.max(1, ...perClass.map((c) => c.n));
  const needsSetup = classes.length === 0 || students.length === 0;

  const strip: [string, string, string][] = [
    ["Students", String(students.length), `in ${classes.length} classes`],
    ["Staff", String(staff), "with access"],
    ["In school today", marked ? `${inSchool}` : "-", marked ? `of ${marked} marked` : "attendance not taken"],
    ["Fees collected", naira(paid), expected ? `of ${naira(expected)}` : "no fees set yet"],
  ];

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} subtitle={`${school.name}, ${term.name} ${term.session}`} />
      {denied && <Notice msg="Your role doesn't have access to that page." />}

      {needsSetup && (
        <Card title="Get your school ready" className="mb-6 border-teal-200 bg-teal-50/50">
          <ol className="grid gap-3 text-sm md:grid-cols-3">
            <li><b>1. Add classes.</b> <Link className={link} href="/academics">Open Academics</Link></li>
            <li><b>2. Add students.</b> <Link className={link} href="/students/new">Enrol one</Link> or <Link className={link} href="/students/import">import a CSV</Link></li>
            <li><b>3. Set fees per class.</b> <Link className={link} href="/fees">Open Fees</Link></li>
          </ol>
        </Card>
      )}

      <div className="mb-6 grid divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
        {strip.map(([label, value, hint]) => (
          <div key={label} className="border-b border-slate-200 p-5 last:border-b-0 sm:border-b-0">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{value}</p>
            <p className="text-xs text-slate-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Fees this term" className="lg:col-span-3" action={<Link className={`${link} text-sm`} href="/fees">Open fees</Link>}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span><b>{naira(paid)}</b> collected</span>
            <span className="text-slate-500">{expected ? `${pct.toFixed(0)}% of ${naira(expected)}` : "Set class fees to track this"}</span>
          </div>
          <Progress value={pct} />
          <h3 className="mb-2 mt-5 text-sm font-semibold">Latest payments</h3>
          {recent.length === 0 ? (
            <Empty>No payments recorded this term.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {recent.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="flex items-center gap-2">
                    <Avatar first={p.student.firstName} last={p.student.lastName} />
                    <span>{p.student.lastName} {p.student.firstName}<span className="block text-xs text-slate-500">{fmtDate(p.paidAt)}, {p.method}</span></span>
                  </span>
                  <b>{naira(p.amount)}</b>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Students per class" className="lg:col-span-2">
          {perClass.length === 0 ? (
            <Empty>No classes yet.</Empty>
          ) : (
            <ul className="space-y-3 text-sm">
              {perClass.map((c) => (
                <li key={c.name}>
                  <div className="mb-1 flex justify-between"><span>{c.name}</span><span className="text-slate-500">{c.n}</span></div>
                  <Progress value={(c.n / biggest) * 100} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Latest notices" className="mt-6" action={<Link className={`${link} text-sm`} href="/notices">All notices</Link>}>
        {notices.length === 0 ? (
          <Empty>Nothing posted yet. Notices you post appear in the student and parent portal.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notices.map((n) => (
              <li key={n.id} className="py-3">
                <p className="flex items-center gap-2 font-medium">{n.title} {n.audience !== "ALL" && <Badge tone="navy">{n.audience === "PARENTS" ? "Parents" : "Students"}</Badge>}</p>
                <p className="line-clamp-2 text-sm text-slate-600">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
