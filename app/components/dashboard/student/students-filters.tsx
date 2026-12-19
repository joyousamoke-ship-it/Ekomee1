"use client";

import { useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Filters = { q: string; class: string; gender: string; status: string };

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value || "all"} onValueChange={(next) => onChange(next === "all" ? "" : next)}>
      <SelectTrigger className="w-full border-slate-300 bg-white" aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{`All ${label.toLowerCase()}`}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Filters live in the address bar, so results can be bookmarked and pagination always agrees with them
export function StudentFilters({ classes, initial }: { classes: string[]; initial: Filters }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(initial.q);
  const hasFilters = !!(initial.q || initial.class || initial.gender || initial.status);

  function push(next: Partial<Filters>) {
    const merged: Filters = { ...initial, q, ...next };
    const params = new URLSearchParams();
    (Object.keys(merged) as (keyof Filters)[]).forEach((key) => {
      if (merged[key]) params.set(key, merged[key]);
    });
    const query = params.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    push({ q: q.trim() });
  }

  return (
    <div className="space-y-3" aria-busy={pending}>
      <form onSubmit={handleSearch} className="flex gap-2" role="search">
        <div className="relative min-w-0 flex-1">
          <Search size={18} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search by name or admission number"
            placeholder="Search by name or admission number"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-[var(--brand,#4338ca)] focus:ring-2 focus:ring-[var(--brand-soft,#c7d2fe)]"
          />
        </div>
        <button type="submit" className="cursor-pointer rounded-xl bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800">
          Search
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        <FilterSelect label="Classes" value={initial.class} options={classes.map((c) => ({ value: c, label: c }))} onChange={(v) => push({ class: v })} />
        <FilterSelect label="Genders" value={initial.gender} options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }]} onChange={(v) => push({ gender: v })} />
        <FilterSelect label="Statuses" value={initial.status} options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} onChange={(v) => push({ status: v })} />
      </div>

      <div className="flex h-5 items-center gap-3 text-sm">
        {pending && <span className="text-slate-500">Updating...</span>}
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              startTransition(() => router.push(pathname));
            }}
            className="flex cursor-pointer items-center gap-1 font-medium text-[var(--brand,#4338ca)] hover:underline"
          >
            <X size={14} aria-hidden /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
