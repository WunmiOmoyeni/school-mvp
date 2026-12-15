"use client";

import { Printer } from "lucide-react";

export function PrintButton({ className, label = "Print" }: { className?: string; label?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      <Printer size={16} /> {label}
    </button>
  );
}
