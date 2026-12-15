import { AccessCodes } from "@/components/access-codes";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";

export default async function AccessPage() {
  const { orgId } = await requireSchool("access");
  const classes = await prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } });
  return (
    <>
      <PageHeader
        title="Student and parent access codes"
        subtitle="Each student gets one code for themselves and one for their parent. Students see results, attendance, timetable and notices. Parents also see fees."
      />
      <AccessCodes classes={classes} />
    </>
  );
}
