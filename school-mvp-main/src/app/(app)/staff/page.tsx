import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { ASSIGNABLE_ROLES } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, btnDanger, btnGhost, input, label, td, th } from "@/lib/ui";
import { addStaff, removeStaff, setStaffRole } from "../actions";

const BLURB: Record<string, string> = {
  admin: "Full access, except changing the owner.",
  teacher: "Attendance, results, notices and viewing students and timetables.",
  bursar: "Fees and receipts, and viewing students.",
};

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { orgId } = await requireSchool("staff");
  const members = await prisma.member.findMany({ where: { organizationId: orgId }, include: { user: true }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader title="Staff" subtitle="Decide who can do what in your school." />
      <Notice msg={msg} />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Add a staff member" className="self-start lg:col-span-2">
          <p className="mb-3 text-sm text-slate-600">They must first create an account on the sign-in page. Then enter the same email here.</p>
          <form action={addStaff} className="space-y-3">
            <div><label className={label}>Email</label><input type="email" name="email" required className={input} /></div>
            <div><label className={label}>Role</label>
              <select name="role" className={input}>{ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}</select></div>
            <button className={btn}>Add to school</button>
          </form>
          <ul className="mt-4 space-y-1 text-xs text-slate-500">
            {Object.entries(BLURB).map(([r, t]) => <li key={r}><b className="capitalize text-slate-700">{r}:</b> {t}</li>)}
          </ul>
        </Card>
        <Card title={`${members.length} on staff`} className="lg:col-span-3">
          <table className="w-full">
            <thead><tr><th className={th}>Name</th><th className={th}>Role</th><th /></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t border-slate-100">
                  <td className={td}>{m.user.name}<span className="block text-xs text-slate-500">{m.user.email}</span></td>
                  <td className={td}>
                    {m.role === "owner" ? (
                      <Badge tone="teal">Owner</Badge>
                    ) : (
                      <form action={setStaffRole} className="flex gap-1">
                        <input type="hidden" name="memberId" value={m.id} />
                        <select name="role" defaultValue={m.role} className={`${input} w-32`}>{ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}</select>
                        <button className={btnGhost}>Save</button>
                      </form>
                    )}
                  </td>
                  <td className={td}>
                    {m.role !== "owner" && <form action={removeStaff}><input type="hidden" name="memberId" value={m.id} /><button className={btnDanger}>Remove</button></form>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
