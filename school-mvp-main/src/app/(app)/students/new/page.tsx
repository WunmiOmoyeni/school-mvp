import { Card, Notice, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, input, label } from "@/lib/ui";
import { createStudent } from "../../actions";

export default async function NewStudent({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { orgId } = await requireSchool("students");
  const classes = await prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } });
  return (
    <>
      <PageHeader title="Enrol a student" />
      <Notice msg={msg} />
      {classes.length === 0 ? (
        <Card>Add a class under Academics first.</Card>
      ) : (
        <Card className="max-w-3xl">
          <form action={createStudent} className="grid gap-4 md:grid-cols-2">
            <div><label className={label}>Admission number</label><input name="admissionNo" required className={input} /></div>
            <div><label className={label}>Class</label>
              <select name="classId" required className={input}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className={label}>First name</label><input name="firstName" required className={input} /></div>
            <div><label className={label}>Last name</label><input name="lastName" required className={input} /></div>
            <div><label className={label}>Gender</label>
              <select name="gender" className={input}><option value="">Not stated</option><option>Female</option><option>Male</option></select></div>
            <div><label className={label}>Date of birth</label><input type="date" name="dob" className={input} /></div>
            <div><label className={label}>Parent or guardian name</label><input name="guardianName" className={input} /></div>
            <div><label className={label}>Parent or guardian phone</label><input name="guardianPhone" className={input} /></div>
            <div className="md:col-span-2"><label className={label}>Parent or guardian email</label><input type="email" name="guardianEmail" className={input} /></div>
            <div className="md:col-span-2"><button className={btn}>Enrol student</button></div>
          </form>
        </Card>
      )}
    </>
  );
}
