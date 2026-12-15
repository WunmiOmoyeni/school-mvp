import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "./prisma";

const DEFAULT_SUBJECTS = ["English Language", "Mathematics", "Basic Science", "Social Studies"];

/** Returns the signed-in user, their active school and the current term. Call at the top of every page/action. */
export async function requireSchool() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const orgId = session.session.activeOrganizationId;
  if (!orgId) redirect("/onboarding");

  const school = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!school) redirect("/onboarding");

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

  return { user: session.user, school, orgId, term };
}
