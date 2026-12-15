import { Card, Notice, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";
import { btn, input, label } from "@/lib/ui";
import { saveProfile } from "../actions";

export default async function Settings({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { orgId, school } = await requireSchool("settings");
  const p = await prisma.schoolProfile.findUnique({ where: { organizationId: orgId } });
  return (
    <>
      <PageHeader title="School settings" subtitle="These details appear on report cards and receipts." />
      <Notice msg={msg} />
      <Card className="max-w-3xl">
        <form action={saveProfile} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><label className={label}>School name</label><input name="name" defaultValue={school.name} required className={input} /></div>
          <div className="md:col-span-2"><label className={label}>Address</label><input name="address" defaultValue={p?.address ?? ""} className={input} /></div>
          <div><label className={label}>Phone</label><input name="phone" defaultValue={p?.phone ?? ""} className={input} /></div>
          <div><label className={label}>Email</label><input type="email" name="email" defaultValue={p?.email ?? ""} className={input} /></div>
          <div><label className={label}>Principal&apos;s name</label><input name="principalName" defaultValue={p?.principalName ?? ""} className={input} /></div>
          <div><label className={label}>Motto</label><input name="motto" defaultValue={p?.motto ?? ""} className={input} /></div>
          <div className="md:col-span-2"><button className={btn}>Save details</button></div>
        </form>
      </Card>
    </>
  );
}
