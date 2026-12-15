import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/grade";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, input, label } from "@/lib/ui";
import { createNotice, deleteNotice } from "../actions";

const WHO = { ALL: "Everyone", PARENTS: "Parents", STUDENTS: "Students" } as const;

export default async function Notices() {
  const { orgId } = await requireSchool("notices");
  const notices = await prisma.announcement.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <>
      <PageHeader title="Notices" subtitle="Post news to the student and parent portal." />
      
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="New notice" className="lg:col-span-2 self-start">
          <form action={createNotice} className="space-y-3">
            <div><label className={label}>Title</label><input name="title" required className={input} /></div>
            <div><label className={label}>Message</label><textarea name="body" rows={5} required className={input} /></div>
            <div><label className={label}>Who sees it</label>
              <select name="audience" className={input}><option value="ALL">Everyone</option><option value="PARENTS">Parents only</option><option value="STUDENTS">Students only</option></select></div>
            <button className={btn}>Post notice</button>
          </form>
        </Card>
        <div className="space-y-3 lg:col-span-3">
          {notices.length === 0 && <Empty>No notices yet.</Empty>}
          {notices.map((n) => (
            <Card key={n.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{n.title}</h2>
                  <p className="text-xs text-slate-500">{fmtDate(n.createdAt)}{n.author ? `, ${n.author}` : ""}</p>
                </div>
                <Badge tone="navy">{WHO[n.audience as keyof typeof WHO] ?? "Everyone"}</Badge>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{n.body}</p>
              <form action={deleteNotice} className="mt-3"><input type="hidden" name="noticeId" value={n.id} /><button className="text-xs text-red-700 hover:underline">Delete</button></form>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
