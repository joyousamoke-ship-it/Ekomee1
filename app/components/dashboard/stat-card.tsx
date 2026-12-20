import type { LucideIcon } from "lucide-react";

// Compact on phones so three or four fit on one screen
export function StatCard({
  title,
  shortTitle,
  value,
  icon: Icon,
}: {
  title: string;
  shortTitle?: string;
  value: number | string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-6">
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft,#eef2ff)] sm:h-10 sm:w-10 sm:rounded-2xl">
        <Icon size={16} className="text-[var(--brand,#4338ca)] sm:h-5 sm:w-5" aria-hidden />
      </div>
      <h2 className="mt-2 text-xs leading-tight text-slate-500 sm:mt-3 sm:text-sm">
        <span className="sm:hidden">{shortTitle ?? title}</span>
        <span className="hidden sm:inline">{title}</span>
      </h2>
      <p className="mt-0.5 text-xl font-bold text-slate-900 sm:mt-1 sm:text-2xl">{value}</p>
    </div>
  );
}
