"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen, CalendarCheck, CalendarDays, ClipboardList, GraduationCap, KeyRound,
  LayoutDashboard, LogOut, Megaphone, Settings, UserCog, Wallet,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { BRAND } from "@/lib/brand";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { href: "/students", label: "Students", icon: GraduationCap, group: "School" },
  { href: "/academics", label: "Academics", icon: BookOpen, group: "School" },
  { href: "/timetable", label: "Timetable", icon: CalendarDays, group: "School" },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck, group: "Every day" },
  { href: "/results", label: "Results", icon: ClipboardList, group: "Every day" },
  { href: "/fees", label: "Fees", icon: Wallet, group: "Every day" },
  { href: "/notices", label: "Notices", icon: Megaphone, group: "Every day" },
  { href: "/staff", label: "Staff", icon: UserCog, group: "Administration" },
  { href: "/access", label: "Portal codes", icon: KeyRound, group: "Administration" },
  { href: "/settings", label: "Settings", icon: Settings, group: "Administration" },
];

type Props = { schoolName: string; userName: string; role: string; term: string; allowed: string[] };

export function Sidebar({ schoolName, userName, role, term, allowed }: Props) {
  const path = usePathname();
  const router = useRouter();
  const items = ITEMS.filter((i) => allowed.includes(i.href));
  const groups = [...new Set(items.map((i) => i.group))];
  const isActive = (href: string) => path === href || path.startsWith(`${href}/`);

  async function signOut() {
    await authClient.signOut();
    router.push("/login");
  }

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-900 text-slate-300 md:sticky md:top-0 md:flex md:h-screen">
        <div className="px-5 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-teal-500 text-lg font-bold text-navy-950">
              {schoolName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold leading-tight text-white" style={{ fontFamily: "var(--font-display)" }}>{schoolName}</p>
              <p className="truncate text-xs text-teal-300">{term}</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {groups.map((g) => (
            <div key={g}>
              <p className="mb-1 px-3 text-xs text-slate-500">{g}</p>
              {items.filter((i) => i.group === g).map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                    isActive(href) ? "bg-teal-500/15 font-medium text-teal-200" : "hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 px-5 py-4">
          <p className="truncate text-sm font-medium text-white">{userName}</p>
          <p className="mb-2 text-xs capitalize text-slate-400">{role}</p>
          <button onClick={signOut} className="flex items-center gap-2 text-sm text-slate-300 hover:text-white">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      <div className="bg-navy-900 text-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="truncate font-semibold" style={{ fontFamily: "var(--font-display)" }}>{schoolName}</span>
          <button onClick={signOut} aria-label="Sign out" className="text-slate-300"><LogOut size={18} /></button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
          {items.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${isActive(href) ? "bg-teal-500 font-medium text-navy-950" : "bg-white/10 text-slate-200"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
