import { BRAND } from "@/lib/brand";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="no-print bg-navy-900 text-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-500 font-bold text-navy-950">S</span>
          <span className="font-semibold" style={{ fontFamily: "var(--font-display)" }}>{BRAND}</span>
          <span className="ml-auto text-sm text-teal-200">Student and parent portal</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}
