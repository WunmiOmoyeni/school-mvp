import { Sidebar } from "@/components/sidebar";
import { allowedHrefs } from "@/lib/permissions";
import { requireSchool } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { school, term, user, role } = await requireSchool();
  return (
    <div className="min-h-screen md:flex">
      <Sidebar
        schoolName={school.name}
        userName={user.name}
        role={role}
        term={`${term.name}, ${term.session}`}
        allowed={allowedHrefs(role)}
      />
      <main className="min-w-0 flex-1 p-4 md:p-8 print:p-0">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
