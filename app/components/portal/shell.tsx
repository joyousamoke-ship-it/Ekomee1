"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/app/lib/client";

export type NavItem = { name: string; href?: string };

export function PortalShell({
  schoolName,
  userName,
  nav,
  children,
}: {
  schoolName: string;
  userName: string;
  nav?: NavItem[];
  children: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const pathname = usePathname();
  const root = nav?.[0]?.href;
  const isActive = (href: string) => (href === root ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  async function handleLogout() {
    setPending(true);
    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      window.location.href = "/login";
    } catch {
      toast.error("Could not log out. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-700 font-bold text-white">
              E
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{schoolName}</p>
              <p className="truncate text-xs text-slate-500">{userName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={pending}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <LogOut size={16} aria-hidden />
            {pending ? "Logging out..." : "Logout"}
          </button>
        </div>
        {nav && (
          <nav aria-label="Portal" className="border-t border-slate-100">
            <ul className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-4 py-2">
              {nav.map((item) => (
                <li key={item.name} className="shrink-0">
                  {item.href ? (
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={`block rounded-xl px-3 py-2 text-sm font-medium ${
                        isActive(item.href)
                          ? "bg-[var(--brand-soft,#eef2ff)] text-[var(--brand,#4338ca)]"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {item.name}
                    </Link>
                  ) : (
                    <span aria-disabled="true" className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-300">
                      {item.name}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">{children}</main>
    </div>
  );
}
