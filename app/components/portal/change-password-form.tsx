"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { changeOwnPassword } from "@/app/actions/accounts/change-password";
import { passwordProblem } from "@/app/lib/passwords";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[var(--brand,#4338ca)] focus:ring-2 focus:ring-[var(--brand-soft,#c7d2fe)]";

export function ChangePasswordForm({ home, required }: { home: string; required?: boolean }) {
  const [values, setValues] = useState({ current: "", next: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const router = useRouter();

  const update = (key: keyof typeof values, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const found = passwordProblem(values.next) ?? (values.next !== values.confirm ? "The new passwords do not match." : null);
    setProblem(found);
    if (found) return;

    setLoading(true);
    try {
      const result = await changeOwnPassword(values);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Password changed");
      setValues({ current: "", next: "", confirm: "" });
      if (required) router.replace(home);
      else router.refresh();
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={loading} className="space-y-4">
      <fieldset disabled={loading} className="min-w-0 space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Current password
          <input type="password" required autoComplete="current-password" value={values.current} onChange={(e) => update("current", e.target.value)} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          New password
          <input type="password" required autoComplete="new-password" value={values.next} onChange={(e) => update("next", e.target.value)} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Confirm new password
          <input type="password" required autoComplete="new-password" value={values.confirm} onChange={(e) => update("confirm", e.target.value)} className={inputClass} />
        </label>
        <p className="text-xs text-slate-500">8+ characters with upper and lower case, a number and a symbol.</p>
        {problem && <p role="alert" className="text-sm text-red-500">{problem}</p>}
        <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand,#4338ca)] py-3 font-medium text-white shadow-[0_8px_20px_var(--brand-shadow,rgba(67,56,202,0.28))] hover:bg-[var(--brand-dark,#3730a3)] disabled:opacity-50">
          {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
          {loading ? "Changing..." : "Change password"}
        </button>
      </fieldset>
    </form>
  );
}
