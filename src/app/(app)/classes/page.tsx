import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, card, input, td, th } from "@/lib/ui";
import { createClass } from "../actions";

export default async function ClassesPage() {
  const { orgId } = await requireSchool();
  const classes = await prisma.schoolClass.findMany({
    where: { organizationId: orgId },
    include: { _count: { select: { students: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Classes</h1>
      <form action={createClass} className="mb-6 flex max-w-md gap-2">
        <input name="name" placeholder="e.g. JSS 1A" required className={input} />
        <button className={btn}>Add class</button>
      </form>
      <div className={card}>
        <table className="w-full">
          <thead><tr><th className={th}>Class</th><th className={th}>Students</th></tr></thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.id} className="border-t border-stone-100">
                <td className={td}>{c.name}</td>
                <td className={td}>{c._count.students}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {classes.length === 0 && <p className="py-4 text-sm text-stone-500">No classes yet. Add one above.</p>}
      </div>
    </>
  );
}
