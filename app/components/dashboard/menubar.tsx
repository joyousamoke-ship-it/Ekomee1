"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NavList, LogoutButton } from "./nav";
import { SchoolMark } from "./schoolmark";

export default function Menubar({ schoolName, logoUrl }: { schoolName: string; schoolCode: string; logoUrl?: string | null }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
      >
        <Menu size={22} />
      </button>

      {open && <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-dvh w-72 flex-col border-r border-slate-200 bg-white transition-all duration-300 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <SchoolMark name={schoolName} logo={logoUrl} size={40} />
            <h2 className="min-w-0 truncate text-base font-semibold text-slate-900">{schoolName}</h2>
          </div>
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X size={22} />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-4">
          <NavList onNavigate={() => setOpen(false)} />
        </nav>

        <LogoutButton />

        <div className="border-t border-slate-100 px-6 py-4 text-center text-xs text-slate-400">
          powered by <span className="font-semibold text-slate-500">Ekomee</span>
        </div>
      </aside>
    </div>
  );
}
