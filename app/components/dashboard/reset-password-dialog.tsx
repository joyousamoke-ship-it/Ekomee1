"use client";

import { useState } from "react";
import { Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { resetAccountPassword } from "@/app/actions/accounts/reset-password";
import { passwordProblem } from "@/app/lib/passwords";

const outlineButton =
  "cursor-pointer rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

// Shared by the student and teacher profiles. The school sets a new password; nothing is emailed.
export function ResetPasswordButton({ kind, id, name }: { kind: "student" | "teacher"; id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<"generate" | "manual">("generate");
  const [manual, setManual] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [result, setResult] = useState<{ password: string; generated: boolean } | null>(null);
  const [reveal, setReveal] = useState(false);

  function close() {
    setOpen(false);
    setMode("generate");
    setManual("");
    setShowManual(false);
    setResult(null);
    setReveal(false);
  }

  async function handleReset() {
    if (pending) return;
    if (mode === "manual") {
      const problem = passwordProblem(manual);
      if (problem) return void toast.error(problem);
    }
    setPending(true);
    try {
      const response = await resetAccountPassword({ kind, id, password: mode === "manual" ? manual : undefined });
      if (!response.success) {
        toast.error(response.error);
        return;
      }
      setResult({ password: response.password, generated: response.generated });
      toast.success(`Password reset for ${name}`);
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      toast.success("Password copied");
    } catch {
      toast.error("Could not copy. Show the password and copy it by hand.");
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${outlineButton} flex items-center gap-2`}>
        <KeyRound size={16} aria-hidden /> Reset password
      </button>

      <Dialog open={open} onOpenChange={(next) => !pending && (next ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-[440px]">
          {result ? (
            <>
              <DialogHeader>
                <DialogTitle>Temporary password ready</DialogTitle>
                <DialogDescription>
                  Share it with {name} through your school&apos;s usual channel. It is shown only now and is not emailed. They must choose a new password when they next log in.
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <code className="min-w-0 flex-1 break-all font-mono text-base text-slate-900">
                  {reveal ? result.password : "\u2022".repeat(result.password.length)}
                </code>
                <button type="button" aria-label={reveal ? "Hide password" : "Show password"} onClick={() => setReveal((v) => !v)} className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-200">
                  {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                <button type="button" aria-label="Copy password" onClick={copy} className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-200">
                  <Copy size={18} />
                </button>
              </div>
              <button type="button" onClick={close} className="w-full cursor-pointer rounded-xl bg-[var(--brand,#4338ca)] py-3 font-medium text-white hover:bg-[var(--brand-dark,#3730a3)]">
                Done
              </button>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Reset password for {name}?</DialogTitle>
                <DialogDescription>Their current password will stop working immediately. No email is sent.</DialogDescription>
              </DialogHeader>
              <fieldset disabled={pending} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-sm font-medium">
                  {(["generate", "manual"] as const).map((option) => (
                    <button key={option} type="button" aria-pressed={mode === option} onClick={() => setMode(option)} className={`cursor-pointer rounded-lg py-2 ${mode === option ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
                      {option === "generate" ? "Generate one" : "Type my own"}
                    </button>
                  ))}
                </div>
                {mode === "manual" && (
                  <div>
                    <div className="flex gap-2">
                      <input type={showManual ? "text" : "password"} aria-label="New password" value={manual} onChange={(e) => setManual(e.target.value)} autoComplete="off" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500" />
                      <button type="button" aria-label={showManual ? "Hide password" : "Show password"} onClick={() => setShowManual((v) => !v)} className="cursor-pointer rounded-lg border border-slate-300 px-3 text-slate-500">
                        {showManual ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">8+ characters with upper and lower case, a number and a symbol.</p>
                  </div>
                )}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={close} className={outlineButton}>Cancel</button>
                  <button type="button" onClick={handleReset} className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
                    {pending ? "Resetting..." : "Reset password"}
                  </button>
                </div>
              </fieldset>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
