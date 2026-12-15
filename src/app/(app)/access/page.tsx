import { AccessCodes } from "@/components/access-codes";
import { prisma } from "@/lib/prisma";
import { requireSchool } from "@/lib/session";

export default async function AccessPage() {
  const { orgId } = await requireSchool();
  const classes = await prisma.schoolClass.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } });
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Student and parent access codes</h1>
      <p className="no-print mb-4 text-sm text-stone-500">
        Each student gets one code for themselves and one for their parent. Students see results and attendance; parents also see fees.
      </p>
      <AccessCodes classes={classes} />
    </>
  );
}
