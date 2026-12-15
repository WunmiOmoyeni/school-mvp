import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireSchool } from "@/lib/session";

const links = [
  ["Dashboard", "/dashboard"],
  ["Classes", "/classes"],
  ["Students", "/students"],
  ["Attendance", "/attendance"],
  ["Results", "/results"],
  ["Fees", "/fees"],
  ["Access codes", "/access"],
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { school, term } = await requireSchool();
  return (
    <div className="mx-auto max-w-5xl px-4 py-4">
      <nav className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-stone-200 pb-3">
        <span className="mr-2 font-semibold">{school.name}</span>
        {links.map(([label, href]) => (
          <Link key={href} href={href} className="text-sm text-stone-600 hover:text-stone-900">{label}</Link>
        ))}
        <span className="ml-auto text-xs text-stone-500">{term.name}, {term.session}</span>
        <SignOutButton />
      </nav>
      {children}
    </div>
  );
}
