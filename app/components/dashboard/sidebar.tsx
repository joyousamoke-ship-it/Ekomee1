import { NavList, LogoutButton } from "./nav";

export default function Sidebar({
  schoolName,
  schoolCode,
  logoUrl,
}: {
  schoolName: string;
  schoolCode: string;
  logoUrl?: string | null;
}) {
  return (
    <aside className="hidden lg:flex sticky top-0 z-30 h-screen w-72 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-6 py-6">
        <h2 className="truncate text-base font-semibold text-slate-900">{schoolName}</h2>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-4 pt-6">
        <NavList />
      </nav>

      <LogoutButton />

      <div className="border-t border-slate-100 px-6 py-4 text-center text-xs text-slate-400">
        powered by <span className="font-semibold text-slate-500">Ekomee</span>
      </div>
    </aside>
  );
}
