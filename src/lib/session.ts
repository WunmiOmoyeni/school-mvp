import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { can } from "./permissions";
import { prisma } from "./prisma";

const DEFAULT_SUBJECTS = ["English Language", "Mathematics", "Basic Science", "Social Studies"];

/**
 * Returns the signed-in user, their active school, their role and the current term.
 * Pass an area (see permissions.ts) to block roles that may not use it.
 */
export async function requireSchool(area?: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const orgId = session.session.activeOrganizationId;
  if (!orgId) redirect("/onboarding");

  const [school, member] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId } }),
    prisma.member.findFirst({ where: { organizationId: orgId, userId: session.user.id } }),
  ]);
  if (!school || !member) redirect("/onboarding");

  const role = member.role.split(",")[0].trim();
  if (area && !can(role, area)) redirect("/dashboard?denied=1");

  let term = await prisma.term.findFirst({ where: { organizationId: orgId, isCurrent: true } });
  if (!term) {
    const y = new Date().getFullYear();
    term = await prisma.term.create({
      data: { organizationId: orgId, session: `${y}/${y + 1}`, name: "First Term", isCurrent: true },
    });
    await prisma.subject.createMany({
      data: DEFAULT_SUBJECTS.map((name) => ({ organizationId: orgId, name })),
      skipDuplicates: true,
    });
  }

  return { user: session.user, school, orgId, term, role };
}
